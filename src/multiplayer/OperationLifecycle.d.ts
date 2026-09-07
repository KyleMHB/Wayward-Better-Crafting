import type { BetterCraftingRequestKind, ICraftApprovalResponse } from "./BetterCraftingProtocol";
import { ServerCraftOperationStore } from "./ServerCraftOperation";
import type { BetterCraftingActionFingerprint } from "./ServerCraftOperation";
export type OperationTerminalState = "completed" | "rejected" | "cancelled" | "failed";
export interface IOperationResult<T> {
    requestId?: number;
    state: OperationTerminalState;
    value?: T;
    error?: unknown;
}
export interface IOperationContext {
    requestId?: number;
    readonly cancelled: boolean;
    readonly cancellationReason?: string;
    reportProgress(current: number, total: number, verb?: string): void;
}
export interface IOperationProgram<T> {
    kind: BetterCraftingRequestKind;
    remote: boolean;
    dispatch?: (requestId: number) => boolean | void;
    execute: (context: IOperationContext) => T | Promise<T>;
    bypass?: boolean;
}
export interface IOperationLifecycleAdapters {
    scheduleTimeout(callback: () => void, delayMs: number): unknown;
    clearScheduledTimeout(handle: unknown): void;
    abortRemote(requestId: number): void;
    setBypass(active: boolean): void;
    reportProgress?(requestId: number | undefined, kind: BetterCraftingRequestKind, current: number, total: number, verb?: string): void;
    onApprovalTimeout?(requestId: number, kind: BetterCraftingRequestKind): void;
    onDispatchFailure?(requestId: number, kind: BetterCraftingRequestKind, error?: unknown): void;
    approvalTimeoutMs?: number;
}
export declare class MultiplayerOperationLifecycle {
    private readonly adapters;
    private nextRequestId;
    private readonly pending;
    private readonly active;
    private bypassDepth;
    constructor(adapters: IOperationLifecycleAdapters);
    handleApproval(approval: Pick<ICraftApprovalResponse, "requestId" | "kind" | "approved">): boolean;
    requestApproval(kind: BetterCraftingRequestKind, dispatch: (requestId: number) => boolean | void): {
        requestId: number;
        promise: Promise<boolean>;
    };
    beginBypass(): () => void;
    withBypass<T>(execute: () => T | Promise<T>): Promise<T>;
    run<T>(program: IOperationProgram<T>): Promise<IOperationResult<T>>;
    cancel(requestId: number, reason?: string): boolean;
    cancelAll(): void;
    cancelCurrent(reason?: string): boolean;
}
export type ServerAuthorizationResult = "authorized" | "occupied" | "invalid";
export declare class ServerOperationLifecycle {
    private readonly store;
    constructor(store: ServerCraftOperationStore);
    authorize(playerKey: number, requestId: number, kind: BetterCraftingRequestKind, actions: readonly BetterCraftingActionFingerprint[]): ServerAuthorizationResult;
    consume(playerKey: number, action: BetterCraftingActionFingerprint): import("./ServerCraftOperation").ServerOperationConsumeResult;
    abort(playerKey: number, requestId: number): boolean;
    invalidate(playerKey: number): boolean;
    disconnect(playerKey: number): void;
    unload(): void;
}
