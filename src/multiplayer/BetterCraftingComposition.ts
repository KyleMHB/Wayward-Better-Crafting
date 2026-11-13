import {
    BETTER_CRAFTING_PROTOCOL_VERSION,
    isCompatibleBetterCraftingProtocolVersion,
} from "./BetterCraftingProtocol";
import type {
    BetterCraftingRequestKind,
    IBetterCraftingProtocolMessage,
    IBetterCraftingRequestStatus,
    IBulkActionAbortRequest,
    ICraftApprovalResponse,
    ISelectionFailureDetails,
} from "./BetterCraftingProtocol";
import {
    MultiplayerOperationLifecycle,
    ServerOperationLifecycle,
} from "./OperationLifecycle";
import type {
    IOperationLifecycleAdapters,
    IOperationProgram,
    IOperationResult,
} from "./OperationLifecycle";
import { ServerCraftOperationStore } from "./ServerCraftOperation";
import type {
    BetterCraftingActionFingerprint,
    IServerCraftOperation,
} from "./ServerCraftOperation";

export interface IServerRequestMessage extends IBetterCraftingProtocolMessage {
    requestId: number;
}

export interface IServerRequestPlan {
    actions?: readonly BetterCraftingActionFingerprint[];
    actionCount?: number;
    message?: string;
    selectionFailure?: ISelectionFailureDetails;
}

export interface IBetterCraftingCompositionAdapters {
    scheduleTimeout: IOperationLifecycleAdapters["scheduleTimeout"];
    clearScheduledTimeout: IOperationLifecycleAdapters["clearScheduledTimeout"];
    abortRemote(request: IBulkActionAbortRequest): void;
    setBypass(active: boolean): void;
    reportProgress?: IOperationLifecycleAdapters["reportProgress"];
    onApprovalTimeout?: IOperationLifecycleAdapters["onApprovalTimeout"];
    onDispatchFailure?: IOperationLifecycleAdapters["onDispatchFailure"];
    approvalTimeoutMs?: number;
    resolvePlayerKey(connection: unknown): number | undefined;
    validateServerRequest?(
        kind: BetterCraftingRequestKind,
        request: IServerRequestMessage,
    ): IServerRequestPlan | undefined;
    planServerRequest(
        connection: unknown,
        kind: BetterCraftingRequestKind,
        request: IServerRequestMessage,
    ): IServerRequestPlan;
    sendApproval(connection: unknown, approval: ICraftApprovalResponse): void;
    presentMessage(message: string): void;
    onUnload?(): void;
}

const VERSION_MISMATCH_MESSAGE = "Better Crafting 1.9.0 must be installed on the server and every client.";

/**
 * Owns the multiplayer lifecycle and ordered server authority. The decorated
 * mod class only translates Wayward values into this interface.
 */
export class BetterCraftingComposition {
    private readonly serverOperations = new ServerCraftOperationStore();
    private readonly serverLifecycle = new ServerOperationLifecycle(this.serverOperations);
    private readonly operationLifecycle: MultiplayerOperationLifecycle;
    private unloaded = false;

    public constructor(private readonly adapters: IBetterCraftingCompositionAdapters) {
        this.operationLifecycle = new MultiplayerOperationLifecycle({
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

    public packetPayload<T extends object>(payload: T): T & { protocolVersion: string } {
        return { ...payload, protocolVersion: BETTER_CRAFTING_PROTOCOL_VERSION };
    }

    public run<T>(program: IOperationProgram<T>): Promise<IOperationResult<T>> {
        return this.operationLifecycle.run(program);
    }

    public handleApproval(approval: ICraftApprovalResponse): boolean {
        if (!isCompatibleBetterCraftingProtocolVersion(approval.protocolVersion)) {
            this.adapters.presentMessage(VERSION_MISMATCH_MESSAGE);
            this.operationLifecycle.cancel(approval.requestId, "protocol_mismatch");
            return false;
        }
        const handled = this.operationLifecycle.handleApproval(approval);
        if (handled && !approval.approved && approval.message) this.adapters.presentMessage(approval.message);
        return handled;
    }

    public handleStatus(status: IBetterCraftingRequestStatus): boolean {
        if (!isCompatibleBetterCraftingProtocolVersion(status.protocolVersion)) {
            this.adapters.presentMessage(VERSION_MISMATCH_MESSAGE);
            return false;
        }
        if (status.state === "error" && status.message) this.adapters.presentMessage(status.message);
        return true;
    }

    public processServerRequest(
        connection: unknown,
        kind: BetterCraftingRequestKind,
        request: IServerRequestMessage,
    ): boolean {
        const requestId = Number.isInteger(request.requestId) ? request.requestId : -1;
        if (!isCompatibleBetterCraftingProtocolVersion(request.protocolVersion)) {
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
            this.reject(
                connection,
                requestId,
                kind,
                validationFailure.message ?? "The requested crafting actions could not be validated.",
                validationFailure.selectionFailure,
            );
            return false;
        }
        if (this.serverOperations.has(playerKey)) {
            this.reject(connection, requestId, kind, "A previous crafting batch is still active.");
            return false;
        }

        let plan: IServerRequestPlan;
        try {
            plan = this.adapters.planServerRequest(connection, kind, request);
        } catch {
            plan = { message: "The requested crafting actions could not be validated." };
        }
        if (!plan.actions?.length) {
            this.reject(
                connection,
                requestId,
                kind,
                plan.message ?? "The requested crafting actions could not be validated.",
                plan.selectionFailure,
            );
            return false;
        }
        const authorization = this.serverLifecycle.authorize(playerKey, requestId, kind, plan.actions);
        if (authorization !== "authorized") {
            this.reject(
                connection,
                requestId,
                kind,
                authorization === "occupied"
                    ? "A previous crafting batch is still active."
                    : "The requested crafting actions could not be validated.",
            );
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

    public abortServerRequest(connection: unknown, request: IBulkActionAbortRequest): boolean {
        if (!isCompatibleBetterCraftingProtocolVersion(request.protocolVersion)) return false;
        const playerKey = this.adapters.resolvePlayerKey(connection);
        return playerKey === undefined ? false : this.serverLifecycle.abort(playerKey, request.requestId);
    }

    /** Returns synchronously because Wayward's pre-action hook cannot await. */
    public authorizeAction(playerKey: number, action: BetterCraftingActionFingerprint | undefined): boolean {
        if (!action) {
            this.serverLifecycle.invalidate(playerKey);
            return false;
        }
        return this.serverLifecycle.consume(playerKey, action) === "accepted";
    }

    public getServerOperation(playerKey: number): IServerCraftOperation | undefined {
        return this.serverOperations.get(playerKey);
    }

    public disconnectPlayer(playerKey: number): boolean {
        return this.serverLifecycle.invalidate(playerKey);
    }

    public cancelCurrent(reason?: string): boolean {
        return this.operationLifecycle.cancelCurrent(reason);
    }

    public cancelAll(): void {
        this.operationLifecycle.cancelAll();
    }

    public unload(): void {
        if (this.unloaded) return;
        this.unloaded = true;
        this.operationLifecycle.cancelAll();
        this.serverLifecycle.unload();
        this.adapters.onUnload?.();
    }

    private reject(
        connection: unknown,
        requestId: number,
        kind: BetterCraftingRequestKind,
        message: string,
        selectionFailure?: ISelectionFailureDetails,
    ): void {
        this.adapters.sendApproval(connection, this.packetPayload({
            requestId,
            kind,
            approved: false,
            message,
            selectionFailure,
        }));
    }
}
