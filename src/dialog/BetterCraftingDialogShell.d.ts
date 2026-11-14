import type Component from "@wayward/game/ui/component/Component";
import Dialog from "@wayward/game/ui/screen/screens/game/component/Dialog";
import type { DialogId, IDialogDescription } from "@wayward/game/ui/screen/screens/game/Dialogs";
import type { SelectionTab, SelectionView } from "./SelectionSession";
export declare const BETTER_CRAFTING_DIALOG_DESCRIPTION: IDialogDescription<false>;
export default class BetterCraftingDialogShell extends Dialog {
    private readonly normalSwitch;
    private readonly bulkSwitch;
    private title;
    private onSelectTab?;
    constructor(id: DialogId);
    private resetIfOffScreen;
    getName(): undefined;
    setTabHandler(handler: ((tab: SelectionTab) => void) | undefined): void;
    getViewPanel(view: SelectionView): Component;
    getFooterContent(): Component;
    showView(view: SelectionView, title: string): void;
    private applyTitle;
}
