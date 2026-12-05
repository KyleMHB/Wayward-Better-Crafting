import Button from "@wayward/game/ui/component/Button";
import Component from "@wayward/game/ui/component/Component";
import { AppendStrategy } from "@wayward/game/ui/component/IComponent";
import TranslationImpl from "@wayward/game/language/impl/TranslationImpl";
import Dialog from "@wayward/game/ui/screen/screens/game/component/Dialog";
import type { DialogId, IDialogDescription } from "@wayward/game/ui/screen/screens/game/Dialogs";

import type { SelectionTab, SelectionView } from "./SelectionSession";

/** Minimum size and default size (in percent of the screen) match the old free-floating panel. */
export const BETTER_CRAFTING_DIALOG_DESCRIPTION: IDialogDescription<false> = {
    minResolution: { x: 280, y: 200 },
    size: { x: 40, y: 60 },
    edges: "center",
    // The dialog always shows a recipe chosen by a click, so a loaded save must never reopen it empty.
    saveOpen: false,
};

/**
 * Vanilla window for Better Crafting. The game constructs a new instance on every open and drops it on
 * close, so it holds no crafting state: the mod-owned `BetterCraftingPanel` mounts its persistent content
 * into this dialog's panels and footer, and takes it back when the dialog closes.
 */
export default class BetterCraftingDialogShell extends Dialog {
    private readonly normalSwitch = new Button();
    private readonly bulkSwitch = new Button();
    private title = "";
    private onSelectTab?: (tab: SelectionTab) => void;

    public constructor(id: DialogId) {
        super(id);
        this.classes.add("better-crafting-dialog");
        // Each view owns an inner scroll port, so the panels drop the vanilla scroll classes; that also
        // removes the scroll fade mask and the scrollbar gutter (vanilla styles `:not(.scrollable)` panels).
        for (const view of ["normal", "bulk", "dismantle"] as const) {
            this.addPanel(view).classes.remove("scrollable", "overflow-y-scroll");
        }

        this.normalSwitch.classes.add("bc-mode-switch");
        this.normalSwitch.setText(TranslationImpl.generator("Normal Crafting"));
        this.normalSwitch.event.subscribe("activate", () => this.onSelectTab?.("normal"));
        this.bulkSwitch.classes.add("bc-mode-switch");
        this.bulkSwitch.setText(TranslationImpl.generator("Bulk Crafting"));
        this.bulkSwitch.event.subscribe("activate", () => this.onSelectTab?.("bulk"));
        // The switch sits after the vanilla icon group rather than inside it: the hidden Back button there
        // collapses with a negative margin, which would pull anything that follows it past the left edge.
        new Component()
            .classes.add("bc-mode-switches")
            .append(this.normalSwitch, this.bulkSwitch)
            .appendTo(this.header, AppendStrategy.after(this.header.iconsLeft));

        // Dialog.onAppend overwrites the header text with getName() on first append, after the open
        // initializer has already chosen the title, so the title is re-applied once loading finishes.
        this.event.subscribe("load", () => {
            this.resetIfOffScreen();
            this.applyTitle();
        });
    }

    /**
     * The game restores saved edges by dialog id, and mod dialog ids are reallocated on load, so a save can
     * hand this dialog another mod's stale position. A layout pass while the window is minimised also
     * pushes edges past the screen. Either leaves the window off screen with only its footer visible.
     */
    private resetIfOffScreen(): void {
        if (Object.values(this.edges).some(edge => edge < 0 || edge > 100)) {
            this.resetSizeAndPosition();
        }
    }

    public override getName(): undefined {
        return undefined;
    }

    public setTabHandler(handler: ((tab: SelectionTab) => void) | undefined): void {
        this.onSelectTab = handler;
    }

    public getViewPanel(view: SelectionView): Component {
        return this.getPanel(view)!;
    }

    public getFooterContent(): Component {
        return this.footer.content;
    }

    /** Shows one view; the Normal/Bulk switch only exists for crafting, so dismantle hides it. */
    public showView(view: SelectionView, title: string): void {
        const crafting = view !== "dismantle";
        this.normalSwitch.toggle(crafting);
        this.bulkSwitch.toggle(crafting);
        this.normalSwitch.setActive(view === "normal");
        this.bulkSwitch.setActive(view === "bulk");
        this.showPanel(view);
        if (title !== this.title) {
            this.title = title;
            this.applyTitle();
        }
    }

    private applyTitle(): void {
        this.header.setText(TranslationImpl.generator(this.title));
    }
}
