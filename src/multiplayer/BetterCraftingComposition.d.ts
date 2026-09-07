import type { BetterCraftingRequestKind, IBetterCraftingProtocolMessage, IBetterCraftingRequestStatus, IBulkActionAbortRequest, ICraftApprovalResponse, ISelectionFailureDetails } from "./BetterCraftingProtocol";
import type { IOperationLifecycleAdapters, IOperationProgram, IOperationResult } from "./OperationLifecycle";
import type { BetterCraftingActionFingerprint, IServerCraftOperation } from "./ServerCraftOperation";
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
    validateServerRequest?(kind: BetterCraftingRequestKind, request: IServerRequestMessage): IServerRequestPlan | undefined;
    planServerRequest(connection: unknown, kind: BetterCraftingRequestKind, request: IServerRequestMessage): IServerRequestPlan;
    sendApproval(connection: unknown, approval: ICraftApprovalResponse): void;
    presentMessage(message: string): void;
    onUnload?(): void;
}
export declare class BetterCraftingComposition {
    private readonly adapters;
    private readonly serverOperations;
    private readonly serverLifecycle;
    private readonly operationLifecycle;
    private unloaded;
    constructor(adapters: IBetterCraftingCompositionAdapters);
    packetPayload<T extends object>(payload: T): T & {
        protocolVersion: string;
    };
    run<T>(program: IOperationProgram<T>): Promise<IOperationResult<T>>;
    handleApproval(approval: ICraftApprovalResponse): boolean;
    handleStatus(status: IBetterCraftingRequestStatus): boolean;
    processServerRequest(connection: unknown, kind: BetterCraftingRequestKind, request: IServerRequestMessage): boolean;
    abortServerRequest(connection: unknown, request: IBulkActionAbortRequest): boolean;
    authorizeAction(playerKey: number, action: BetterCraftingActionFingerprint | undefined): boolean;
    getServerOperation(playerKey: number): IServerCraftOperation | undefined;
    disconnectPlayer(playerKey: number): boolean;
    cancelCurrent(reason?: string): boolean;
    cancelAll(): void;
    unload(): void;
    private reject;
}
