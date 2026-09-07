import { buildCraftExecutionPayload, isSplitConsumption, partitionSelectedItems } from "../craftingSelection";
import { getBulkCandidateSectionKey, validateBulkCandidateOrder } from "../crafting/BulkCandidateOrder";
import type { IBulkCandidateSection } from "../crafting/BulkCandidateOrder";
import { BulkSelectionPolicy } from "../crafting/BulkSelectionPolicy";
import type { BulkSelectionSemantic, IBulkIterationInput } from "../crafting/BulkSelectionPolicy";
import {
    isValidBulkCraftRequestPayload,
    isValidDismantleRequestPayload,
} from "./BetterCraftingProtocol";
import type {
    BetterCraftingRequestKind,
    IBulkCraftRequest,
    ICraftSelectionRequest,
    IDismantleRequest,
    ISelectionFailureDetails,
    ISelectionSlotIds,
} from "./BetterCraftingProtocol";
import type { BetterCraftingActionFingerprint } from "./ServerCraftOperation";

export interface IAuthorityRecipeComponent {
    type: number;
    requiredAmount: number;
    consumedAmount: number;
}

export interface IAuthorityRecipe {
    baseComponent?: number;
    components: readonly IAuthorityRecipeComponent[];
}

export interface IAuthorityDismantleDescription {
    required?: number;
}

export interface ISelectionResolutionFailure extends ISelectionFailureDetails {
    message: string;
}

export interface IServerRequestPlan {
    actions?: readonly BetterCraftingActionFingerprint[];
    actionCount?: number;
    message?: string;
    selectionFailure?: ISelectionFailureDetails;
}

export interface IVanillaBypassRequest {
    itemType: number;
    requiredItemIds: number[];
    consumedItemIds: number[];
    baseItemId?: number;
}

export interface IServerRequestPlannerAdapters<TPlayer, TItem> {
    getRecipe(itemType: number): IAuthorityRecipe | undefined;
    getDismantle(itemType: number): IAuthorityDismantleDescription | undefined;
    findMatchingItems(player: TPlayer, type: number, cache?: Map<string, TItem[]>): TItem[];
    getItemId(item: TItem): number | undefined;
    isProtected(item: TItem): boolean;
    createSelectionFailure(
        reason: ISelectionFailureDetails["reason"],
        details: Omit<ISelectionResolutionFailure, "reason" | "message">,
    ): ISelectionResolutionFailure;
    onSelectionFailure?(context: string, requestId: number, failure: ISelectionResolutionFailure): void;
}

type Resolution<T> = { value?: T; failure?: ISelectionResolutionFailure };

export class ServerRequestPlanner<TPlayer, TItem> {
    private readonly bulkSelectionPolicy = new BulkSelectionPolicy();

    public constructor(
        private readonly adapters: IServerRequestPlannerAdapters<TPlayer, TItem>,
        private readonly maxBulkQuantity = 256,
    ) {}

    public validate(kind: BetterCraftingRequestKind, request: unknown): IServerRequestPlan | undefined {
        if (kind === "dismantle") {
            return isValidDismantleRequestPayload(request)
                ? undefined
                : { message: "Malformed dismantle request payload." };
        }
        if (kind !== "bulkCraft") return;
        const bulkRequest = request as IBulkCraftRequest;
        if (!Number.isInteger(bulkRequest?.quantity)
            || bulkRequest.quantity <= 0
            || bulkRequest.quantity > this.maxBulkQuantity) {
            return { message: `Bulk craft quantity must be between 1 and ${this.maxBulkQuantity}.` };
        }
        const recipe = this.adapters.getRecipe(bulkRequest.itemType);
        if (!recipe) return { message: "No recipe was found for that craft request." };
        return isValidBulkCraftRequestPayload(bulkRequest, recipe.components.length)
            ? undefined
            : { message: "Malformed bulk craft request payload." };
    }

    public plan(player: TPlayer, kind: BetterCraftingRequestKind, request: any): IServerRequestPlan {
        switch (kind) {
            case "craft": return this.planCraft(player, request);
            case "bulkCraft": return this.planBulkCraft(player, request);
            case "dismantle": return this.planDismantle(player, request);
            case "vanillaBypass": return this.planVanillaBypass(request);
        }
    }

    private planCraft(player: TPlayer, request: ICraftSelectionRequest): IServerRequestPlan {
        const resolved = this.resolveCraftSelection(player, request);
        if (!resolved.value) return this.failed("Craft request", request.requestId, resolved.failure, "Your crafting selection is no longer valid.");
        return {
            actions: [{
                kind: "craft",
                itemType: request.itemType,
                requiredItemIds: resolved.value.required.map(item => this.adapters.getItemId(item)!),
                consumedItemIds: resolved.value.consumed.map(item => this.adapters.getItemId(item)!),
                baseItemId: resolved.value.base === undefined ? undefined : this.adapters.getItemId(resolved.value.base),
            }],
            actionCount: 1,
        };
    }

    private planBulkCraft(player: TPlayer, request: IBulkCraftRequest): IServerRequestPlan {
        const policyInput = this.createBulkPolicyInput(player, request, new Set(), new Map());
        const plan = policyInput.value ? this.bulkSelectionPolicy.plan(policyInput.value, request.quantity) : undefined;
        if (!plan?.ok) {
            const failure = policyInput.failure ?? (plan?.failure
                ? this.adapters.createSelectionFailure(plan.failure.reason, plan.failure)
                : this.adapters.createSelectionFailure("itemUnavailable", { requestedItemIds: [], candidateItemIds: [] }));
            return this.failed("Bulk craft request", request.requestId, failure, failure.message);
        }
        return {
            actions: plan.iterations.map(resolved => ({
                kind: "craft" as const,
                itemType: request.itemType,
                requiredItemIds: resolved.required.map(item => this.adapters.getItemId(item)!),
                consumedItemIds: resolved.consumed.map(item => this.adapters.getItemId(item)!),
                baseItemId: resolved.base === undefined ? undefined : this.adapters.getItemId(resolved.base),
            })),
            actionCount: request.quantity,
        };
    }

    private planDismantle(player: TPlayer, request: IDismantleRequest): IServerRequestPlan {
        if (!this.adapters.getDismantle(request.itemType)) return { message: "No dismantle data was found for that item." };
        const targets = this.resolveDismantleTargets(player, request);
        if (!targets?.length) return { message: "Your dismantle targets are no longer valid." };
        return {
            actions: targets.map(target => ({
                kind: "dismantle" as const,
                itemType: request.itemType,
                targetItemId: this.adapters.getItemId(target)!,
                requiredItemId: request.requiredItemId,
            })),
            actionCount: targets.length,
        };
    }

    private planVanillaBypass(request: IVanillaBypassRequest): IServerRequestPlan {
        if (!this.adapters.getRecipe(request.itemType)) return { message: "No recipe was found for that vanilla bypass request." };
        return {
            actions: [{
                kind: "craft",
                itemType: request.itemType as ICraftSelectionRequest["itemType"],
                requiredItemIds: request.requiredItemIds,
                consumedItemIds: request.consumedItemIds,
                baseItemId: request.baseItemId,
            }],
            actionCount: 1,
        };
    }

    private resolveCraftSelection(player: TPlayer, request: ICraftSelectionRequest): Resolution<{ required: TItem[]; consumed: TItem[]; base?: TItem }> {
        const recipe = this.adapters.getRecipe(request.itemType);
        if (!recipe) return { failure: this.failure("itemUnavailable", { requestedItemIds: [], candidateItemIds: [] }) };
        const selections = this.buildSlotSelectionMap(request.slotSelections);
        const reservedIds = new Set<number>();
        const resolvedSelections: TItem[][] = [];
        for (let slotIndex = 0; slotIndex < recipe.components.length; slotIndex++) {
            const component = recipe.components[slotIndex];
            const selectedIds = selections.get(slotIndex) ?? [];
            if (selectedIds.length < component.requiredAmount) {
                return { failure: this.failure("missingSelection", {
                    slotIndex,
                    itemTypeOrGroup: component.type,
                    requestedItemIds: selectedIds,
                    candidateItemIds: this.ids(this.adapters.findMatchingItems(player, component.type)),
                }) };
            }
            const resolved = this.resolveSelectedItems(player, component.type, selectedIds, reservedIds, { slotIndex });
            if (!resolved.value || resolved.value.length < component.requiredAmount) return { failure: resolved.failure };
            resolvedSelections.push(partitionSelectedItems(resolved.value, component.requiredAmount, component.consumedAmount).required);
        }
        let base: TItem | undefined;
        if (recipe.baseComponent !== undefined) {
            if (request.baseItemId === undefined) {
                return { failure: this.failure("missingSelection", {
                    slotIndex: -1,
                    itemTypeOrGroup: recipe.baseComponent,
                    candidateItemIds: this.ids(this.adapters.findMatchingItems(player, recipe.baseComponent)),
                }) };
            }
            const resolved = this.resolveSelectedItems(player, recipe.baseComponent, [request.baseItemId], reservedIds, {
                slotIndex: -1,
                failureReason: "baseUnavailable",
            });
            if (!resolved.value?.length) return { failure: resolved.failure };
            base = resolved.value[0];
        }
        const payload = buildCraftExecutionPayload(resolvedSelections, (_, slotIndex) => recipe.components[slotIndex]);
        return { value: { required: payload.required, consumed: payload.consumed, base } };
    }

    private resolveSelectedItems(
        player: TPlayer,
        type: number,
        itemIds: readonly number[],
        reservedIds: Set<number>,
        options: { slotIndex?: number; failureReason?: ISelectionFailureDetails["reason"]; cache?: Map<string, TItem[]>; allowProtectedItems?: boolean } = {},
    ): Resolution<TItem[]> {
        const candidates = this.adapters.findMatchingItems(player, type, options.cache);
        const candidateItemIds = this.ids(candidates);
        const byId = new Map<number, TItem>();
        for (const candidate of candidates) {
            const id = this.adapters.getItemId(candidate);
            if (id !== undefined && !byId.has(id)) byId.set(id, candidate);
        }
        const resolved: TItem[] = [];
        for (const itemId of itemIds) {
            if (reservedIds.has(itemId)) return { failure: this.failure("duplicateSelection", { slotIndex: options.slotIndex, itemTypeOrGroup: type, requestedItemIds: [...itemIds], candidateItemIds }) };
            const item = byId.get(itemId);
            if (!item) return { failure: this.failure(options.failureReason ?? "itemUnavailable", { slotIndex: options.slotIndex, itemTypeOrGroup: type, requestedItemIds: [...itemIds], candidateItemIds }) };
            if (this.adapters.isProtected(item) && !options.allowProtectedItems) return { failure: this.failure("itemProtected", { slotIndex: options.slotIndex, itemTypeOrGroup: type, requestedItemIds: [...itemIds], candidateItemIds }) };
            reservedIds.add(itemId);
            resolved.push(item);
        }
        return { value: resolved };
    }

    private createBulkPolicyInput(
        player: TPlayer,
        request: IBulkCraftRequest,
        permanentlyConsumedIds: ReadonlySet<number>,
        cache: Map<string, TItem[]>,
    ): Resolution<IBulkIterationInput<TItem>> {
        const recipe = this.adapters.getRecipe(request.itemType);
        if (!recipe) return { failure: this.failure("itemUnavailable", { requestedItemIds: [], candidateItemIds: [] }) };
        const expectedSections: IBulkCandidateSection[] = [];
        if (recipe.baseComponent !== undefined) expectedSections.push({ slotIndex: -1, semantic: "base" });
        for (let slotIndex = 0; slotIndex < recipe.components.length; slotIndex++) {
            const component = recipe.components[slotIndex];
            if (isSplitConsumption(component.requiredAmount, component.consumedAmount)) {
                expectedSections.push({ slotIndex, semantic: "consumed" }, { slotIndex, semantic: "used" });
            } else {
                expectedSections.push({ slotIndex, semantic: component.consumedAmount > 0 ? "consumed" : "tool" });
            }
        }
        const excludedIds = new Set(request.excludedIds);
        const validated = validateBulkCandidateOrder({
            entries: request.candidateOrder,
            expectedSections,
            getAvailableCandidates: (slotIndex, semantic) => {
                const type = semantic === "base" ? recipe.baseComponent : recipe.components[slotIndex]?.type;
                return type === undefined ? [] : this.adapters.findMatchingItems(player, type, cache);
            },
            excludedIds,
            allowProtectedItems: request.allowProtectedItems,
            getId: item => this.adapters.getItemId(item),
            isProtected: item => this.adapters.isProtected(item),
        });
        if (!validated.ok) {
            const { reason, ...details } = validated.failure;
            return { failure: this.failure(reason, details) };
        }
        const section = (slotIndex: number, semantic: BulkSelectionSemantic): TItem[] => validated.sections.get(getBulkCandidateSectionKey(slotIndex, semantic)) ?? [];
        return { value: {
            recipe: { components: recipe.components.map(component => ({ ...component, itemTypeOrGroup: component.type })) },
            baseCandidates: recipe.baseComponent === undefined ? undefined : section(-1, "base"),
            candidates: (slotIndex, semantic) => section(slotIndex, semantic),
            pinnedToolSelections: this.buildSlotSelectionMap(request.pinnedToolSelections),
            pinnedUsedSelections: this.buildSlotSelectionMap(request.pinnedUsedSelections),
            excludedIds,
            permanentlyConsumedIds,
            allowProtectedItems: request.allowProtectedItems,
            getId: item => this.adapters.getItemId(item),
            isProtected: item => this.adapters.isProtected(item),
        } };
    }

    private resolveDismantleTargets(player: TPlayer, request: IDismantleRequest): TItem[] | undefined {
        const dismantle = this.adapters.getDismantle(request.itemType);
        if (!dismantle || (request.requiredItemId !== undefined && request.targetItemIds.includes(request.requiredItemId))) return;
        if (request.requiredItemId !== undefined) {
            if (dismantle.required === undefined) return;
            const required = this.adapters.findMatchingItems(player, dismantle.required).find(item => this.adapters.getItemId(item) === request.requiredItemId);
            if (!required || (this.adapters.isProtected(required) && !request.allowProtectedItems)) return;
        }
        const byId = new Map(this.adapters.findMatchingItems(player, request.itemType).map(item => [this.adapters.getItemId(item), item]));
        const resolved: TItem[] = [];
        for (const itemId of request.targetItemIds) {
            const item = byId.get(itemId);
            if (!item || (this.adapters.isProtected(item) && !request.allowProtectedItems)) return;
            resolved.push(item);
        }
        return resolved;
    }

    private buildSlotSelectionMap(selections: readonly ISelectionSlotIds[]): Map<number, number[]> {
        return new Map(selections.map(selection => [selection.slotIndex, [...selection.itemIds]]));
    }

    private ids(items: readonly TItem[]): number[] {
        return items.map(item => this.adapters.getItemId(item)).filter((id): id is number => id !== undefined);
    }

    private failure(reason: ISelectionFailureDetails["reason"], details: Omit<ISelectionResolutionFailure, "reason" | "message">): ISelectionResolutionFailure {
        return this.adapters.createSelectionFailure(reason, details);
    }

    private failed(context: string, requestId: number, failure: ISelectionResolutionFailure | undefined, fallback: string): IServerRequestPlan {
        if (failure) this.adapters.onSelectionFailure?.(context, requestId, failure);
        return { message: failure?.message ?? fallback, selectionFailure: failure };
    }
}
