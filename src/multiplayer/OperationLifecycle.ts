import type { BetterCraftingRequestKind, ICraftApprovalResponse } from "./BetterCraftingProtocol";
import {
    ServerCraftOperationStore,
} from "./ServerCraftOperation";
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

interface IPendingOperation {
    kind: BetterCraftingRequestKind;
    timeout: unknown;
    resolve: (approved: boolean) => void;
}

interface IActiveOperation {
    cancelled: boolean;
    cancellationReason?: string;
}

export class MultiplayerOperationLifecycle {
    private nextRequestId = 1;
    private readonly pending = new Map<number, IPendingOperation>();
    private readonly active = new Map<number, IActiveOperation>();
    private bypassDepth = 0;

    public constructor(private readonly adapters: IOperationLifecycleAdapters) {}

    public handleApproval(approval: Pick<ICraftApprovalResponse, "requestId" | "kind" | "approved">): boolean {
        const pending = this.pending.get(approval.requestId);
        if (!pending || pending.kind !== approval.kind) return false;
        this.pending.delete(approval.requestId);
        this.adapters.clearScheduledTimeout(pending.timeout);
        pending.resolve(approval.approved);
        return true;
    }

    public requestApproval(kind: BetterCraftingRequestKind, dispatch: (requestId: number) => boolean | void): { requestId: number; promise: Promise<boolean> } {
        const requestId = this.nextRequestId++;
        const promise = new Promise<boolean>(resolve => {
            const timeout = this.adapters.scheduleTimeout(() => {
                const pending = this.pending.get(requestId);
                if (!pending) return;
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
        } catch (error) {
            this.adapters.onDispatchFailure?.(requestId, kind, error);
            this.cancel(requestId);
        }
        void promise.then(approved => {
            if (!approved) this.adapters.abortRemote(requestId);
        });
        return { requestId, promise };
    }

    public beginBypass(): () => void {
        if (this.bypassDepth++ === 0) this.adapters.setBypass(true);
        let active = true;
        return () => {
            if (!active) return;
            active = false;
            if (--this.bypassDepth === 0) this.adapters.setBypass(false);
        };
    }

    public async withBypass<T>(execute: () => T | Promise<T>): Promise<T> {
        const cleanup = this.beginBypass();
        try {
            return await execute();
        } finally {
            cleanup();
        }
    }

    public async run<T>(program: IOperationProgram<T>): Promise<IOperationResult<T>> {
        let requestId: number | undefined;
        if (program.remote) {
            const approval = this.requestApproval(program.kind, program.dispatch ?? (() => false));
            requestId = approval.requestId;
            if (!await approval.promise) return { requestId, state: "rejected" };
        }

        const active: IActiveOperation = { cancelled: false };
        if (requestId !== undefined) this.active.set(requestId, active);
        try {
            const context: IOperationContext = {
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
        } catch (error) {
            return { requestId, state: "failed", error };
        } finally {
            if (requestId !== undefined) this.active.delete(requestId);
            if (requestId !== undefined) this.adapters.abortRemote(requestId);
        }
    }

    public cancel(requestId: number, reason?: string): boolean {
        const pending = this.pending.get(requestId);
        if (pending) {
            this.pending.delete(requestId);
            this.adapters.clearScheduledTimeout(pending.timeout);
            pending.resolve(false);
            return true;
        }
        const active = this.active.get(requestId);
        if (!active || active.cancelled) return false;
        active.cancelled = true;
        active.cancellationReason = reason;
        return true;
    }

    public cancelAll(): void {
        for (const requestId of [...this.pending.keys()]) this.cancel(requestId);
        for (const requestId of [...this.active.keys()]) this.cancel(requestId, "cancel_all");
    }

    public cancelCurrent(reason?: string): boolean {
        const requestIds = this.active.size > 0 ? [...this.active.keys()] : [...this.pending.keys()];
        const requestId = requestIds[requestIds.length - 1];
        return requestId === undefined ? false : this.cancel(requestId, reason);
    }
}

export type ServerAuthorizationResult = "authorized" | "occupied" | "invalid";

function isItemId(value: unknown): value is number {
    return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isSerializableFingerprint(value: unknown): value is BetterCraftingActionFingerprint {
    if (typeof value !== "object" || value === null) return false;
    const action = value as {
        kind?: unknown;
        itemType?: unknown;
        requiredItemIds?: unknown;
        consumedItemIds?: unknown;
        baseItemId?: unknown;
        targetItemId?: unknown;
        requiredItemId?: unknown;
    };
    if (!isItemId(action.itemType)) return false;
    if (action.kind === "dismantle") {
        return isItemId(action.targetItemId)
            && (action.requiredItemId === undefined || isItemId(action.requiredItemId));
    }
    const requiredItemIds = action.requiredItemIds;
    const consumedItemIds = action.consumedItemIds;
    if (action.kind !== "craft" || !Array.isArray(requiredItemIds) || !Array.isArray(consumedItemIds)) return false;
    if (!requiredItemIds.every(isItemId) || !consumedItemIds.every(isItemId)) return false;
    if (new Set(requiredItemIds).size !== requiredItemIds.length) return false;
    if (new Set(consumedItemIds).size !== consumedItemIds.length) return false;
    if (!consumedItemIds.every(itemId => requiredItemIds.includes(itemId))) return false;
    return action.baseItemId === undefined || isItemId(action.baseItemId);
}

/** Synchronous adapter for Wayward's server packet and action hooks. */
export class ServerOperationLifecycle {
    public constructor(private readonly store: ServerCraftOperationStore) {}

    public authorize(
        playerKey: number,
        requestId: number,
        kind: BetterCraftingRequestKind,
        actions: readonly BetterCraftingActionFingerprint[],
    ): ServerAuthorizationResult {
        if (!isItemId(playerKey) || !isItemId(requestId) || actions.length === 0 || !actions.every(isSerializableFingerprint)) {
            return "invalid";
        }
        if (this.store.has(playerKey)) return "occupied";
        this.store.create(playerKey, requestId, kind, actions);
        return "authorized";
    }

    public consume(playerKey: number, action: BetterCraftingActionFingerprint) {
        if (!isSerializableFingerprint(action)) {
            this.store.clearPlayer(playerKey);
            return "mismatch" as const;
        }
        return this.store.consume(playerKey, action);
    }

    public abort(playerKey: number, requestId: number): boolean {
        return this.store.abort(playerKey, requestId);
    }

    public invalidate(playerKey: number): boolean {
        return this.store.clearPlayer(playerKey);
    }

    public disconnect(playerKey: number): void {
        this.store.clearPlayer(playerKey);
    }

    public unload(): void {
        this.store.clear();
    }
}
