import type { BetterCraftingRequestKind, ISelectionFailureDetails } from "./BetterCraftingProtocol";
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
    createSelectionFailure(reason: ISelectionFailureDetails["reason"], details: Omit<ISelectionResolutionFailure, "reason" | "message">): ISelectionResolutionFailure;
    onSelectionFailure?(context: string, requestId: number, failure: ISelectionResolutionFailure): void;
}
export declare class ServerRequestPlanner<TPlayer, TItem> {
    private readonly adapters;
    private readonly maxBulkQuantity;
    private readonly bulkSelectionPolicy;
    constructor(adapters: IServerRequestPlannerAdapters<TPlayer, TItem>, maxBulkQuantity?: number);
    validate(kind: BetterCraftingRequestKind, request: unknown): IServerRequestPlan | undefined;
    plan(player: TPlayer, kind: BetterCraftingRequestKind, request: any): IServerRequestPlan;
    private planCraft;
    private planBulkCraft;
    private planDismantle;
    private planVanillaBypass;
    private resolveCraftSelection;
    private resolveSelectedItems;
    private createBulkPolicyInput;
    private resolveDismantleTargets;
    private buildSlotSelectionMap;
    private ids;
    private failure;
    private failed;
}
