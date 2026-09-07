define(["require", "exports", "./BetterCraftingProtocol", "./OperationLifecycle", "./ServerCraftOperation"], function (require, exports, BetterCraftingProtocol_1, OperationLifecycle_1, ServerCraftOperation_1) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.BetterCraftingComposition = void 0;
    const VERSION_MISMATCH_MESSAGE = "Better Crafting 1.9.0 must be installed on the server and every client.";
    class BetterCraftingComposition {
        constructor(adapters) {
            this.adapters = adapters;
            this.serverOperations = new ServerCraftOperation_1.ServerCraftOperationStore();
            this.serverLifecycle = new OperationLifecycle_1.ServerOperationLifecycle(this.serverOperations);
            this.unloaded = false;
            this.operationLifecycle = new OperationLifecycle_1.MultiplayerOperationLifecycle({
                scheduleTimeout: adapters.scheduleTimeout,
                clearScheduledTimeout: adapters.clearScheduledTimeout,
                abortRemote: requestId => adapters.abortRemote(this.packetPayload({ requestId })),
                setBypass: adapters.setBypass,
                reportProgress: adapters.reportProgress,
                onApprovalTimeout: adapters.onApprovalTimeout,
                onDispatchFailure: adapters.onDispatchFailure,
                approvalTimeoutMs: adapters.approvalTimeoutMs,
            });
        }
        packetPayload(payload) {
            return { ...payload, protocolVersion: BetterCraftingProtocol_1.BETTER_CRAFTING_PROTOCOL_VERSION };
        }
        run(program) {
            return this.operationLifecycle.run(program);
        }
        handleApproval(approval) {
            if (!(0, BetterCraftingProtocol_1.isCompatibleBetterCraftingProtocolVersion)(approval.protocolVersion)) {
                this.adapters.presentMessage(VERSION_MISMATCH_MESSAGE);
                this.operationLifecycle.cancel(approval.requestId, "protocol_mismatch");
                return false;
            }
            const handled = this.operationLifecycle.handleApproval(approval);
            if (handled && !approval.approved && approval.message)
                this.adapters.presentMessage(approval.message);
            return handled;
        }
        handleStatus(status) {
            if (!(0, BetterCraftingProtocol_1.isCompatibleBetterCraftingProtocolVersion)(status.protocolVersion)) {
                this.adapters.presentMessage(VERSION_MISMATCH_MESSAGE);
                return false;
            }
            if (status.state === "error" && status.message)
                this.adapters.presentMessage(status.message);
            return true;
        }
        processServerRequest(connection, kind, request) {
            const requestId = Number.isInteger(request.requestId) ? request.requestId : -1;
            if (!(0, BetterCraftingProtocol_1.isCompatibleBetterCraftingProtocolVersion)(request.protocolVersion)) {
                this.reject(connection, requestId, kind, VERSION_MISMATCH_MESSAGE);
                return false;
            }
            const playerKey = this.adapters.resolvePlayerKey(connection);
            if (playerKey === undefined) {
                this.reject(connection, requestId, kind, "The requesting player could not be resolved.");
                return false;
            }
            const validationFailure = this.adapters.validateServerRequest?.(kind, request);
            if (validationFailure) {
                this.reject(connection, requestId, kind, validationFailure.message ?? "The requested crafting actions could not be validated.", validationFailure.selectionFailure);
                return false;
            }
            if (this.serverOperations.has(playerKey)) {
                this.reject(connection, requestId, kind, "A previous crafting batch is still active.");
                return false;
            }
            let plan;
            try {
                plan = this.adapters.planServerRequest(connection, kind, request);
            }
            catch {
                plan = { message: "The requested crafting actions could not be validated." };
            }
            if (!plan.actions?.length) {
                this.reject(connection, requestId, kind, plan.message ?? "The requested crafting actions could not be validated.", plan.selectionFailure);
                return false;
            }
            const authorization = this.serverLifecycle.authorize(playerKey, requestId, kind, plan.actions);
            if (authorization !== "authorized") {
                this.reject(connection, requestId, kind, authorization === "occupied"
                    ? "A previous crafting batch is still active."
                    : "The requested crafting actions could not be validated.");
                return false;
            }
            this.adapters.sendApproval(connection, this.packetPayload({
                requestId,
                kind,
                approved: true,
                actionCount: plan.actionCount ?? plan.actions.length,
            }));
            return true;
        }
        abortServerRequest(connection, request) {
            if (!(0, BetterCraftingProtocol_1.isCompatibleBetterCraftingProtocolVersion)(request.protocolVersion))
                return false;
            const playerKey = this.adapters.resolvePlayerKey(connection);
            return playerKey === undefined ? false : this.serverLifecycle.abort(playerKey, request.requestId);
        }
        authorizeAction(playerKey, action) {
            if (!action) {
                this.serverLifecycle.invalidate(playerKey);
                return false;
            }
            return this.serverLifecycle.consume(playerKey, action) === "accepted";
        }
        getServerOperation(playerKey) {
            return this.serverOperations.get(playerKey);
        }
        disconnectPlayer(playerKey) {
            return this.serverLifecycle.invalidate(playerKey);
        }
        cancelCurrent(reason) {
            return this.operationLifecycle.cancelCurrent(reason);
        }
        cancelAll() {
            this.operationLifecycle.cancelAll();
        }
        unload() {
            if (this.unloaded)
                return;
            this.unloaded = true;
            this.operationLifecycle.cancelAll();
            this.serverLifecycle.unload();
            this.adapters.onUnload?.();
        }
        reject(connection, requestId, kind, message, selectionFailure) {
            this.adapters.sendApproval(connection, this.packetPayload({
                requestId,
                kind,
                approved: false,
                message,
                selectionFailure,
            }));
        }
    }
    exports.BetterCraftingComposition = BetterCraftingComposition;
});
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiQmV0dGVyQ3JhZnRpbmdDb21wb3NpdGlvbi5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIkJldHRlckNyYWZ0aW5nQ29tcG9zaXRpb24udHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7OztJQThEQSxNQUFNLHdCQUF3QixHQUFHLHlFQUF5RSxDQUFDO0lBTTNHLE1BQWEseUJBQXlCO1FBTWxDLFlBQW9DLFFBQTRDO1lBQTVDLGFBQVEsR0FBUixRQUFRLENBQW9DO1lBTC9ELHFCQUFnQixHQUFHLElBQUksZ0RBQXlCLEVBQUUsQ0FBQztZQUNuRCxvQkFBZSxHQUFHLElBQUksNkNBQXdCLENBQUMsSUFBSSxDQUFDLGdCQUFnQixDQUFDLENBQUM7WUFFL0UsYUFBUSxHQUFHLEtBQUssQ0FBQztZQUdyQixJQUFJLENBQUMsa0JBQWtCLEdBQUcsSUFBSSxrREFBNkIsQ0FBQztnQkFDeEQsZUFBZSxFQUFFLFFBQVEsQ0FBQyxlQUFlO2dCQUN6QyxxQkFBcUIsRUFBRSxRQUFRLENBQUMscUJBQXFCO2dCQUNyRCxXQUFXLEVBQUUsU0FBUyxDQUFDLEVBQUUsQ0FBQyxRQUFRLENBQUMsV0FBVyxDQUFDLElBQUksQ0FBQyxhQUFhLENBQUMsRUFBRSxTQUFTLEVBQUUsQ0FBQyxDQUFDO2dCQUNqRixTQUFTLEVBQUUsUUFBUSxDQUFDLFNBQVM7Z0JBQzdCLGNBQWMsRUFBRSxRQUFRLENBQUMsY0FBYztnQkFDdkMsaUJBQWlCLEVBQUUsUUFBUSxDQUFDLGlCQUFpQjtnQkFDN0MsaUJBQWlCLEVBQUUsUUFBUSxDQUFDLGlCQUFpQjtnQkFDN0MsaUJBQWlCLEVBQUUsUUFBUSxDQUFDLGlCQUFpQjthQUNoRCxDQUFDLENBQUM7UUFDUCxDQUFDO1FBRU0sYUFBYSxDQUFtQixPQUFVO1lBQzdDLE9BQU8sRUFBRSxHQUFHLE9BQU8sRUFBRSxlQUFlLEVBQUUseURBQWdDLEVBQUUsQ0FBQztRQUM3RSxDQUFDO1FBRU0sR0FBRyxDQUFJLE9BQTZCO1lBQ3ZDLE9BQU8sSUFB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