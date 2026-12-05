define(["require", "exports", "@wayward/game/ui/component/Button", "@wayward/game/ui/component/Component", "@wayward/game/ui/component/IComponent", "@wayward/game/language/impl/TranslationImpl", "@wayward/game/ui/screen/screens/game/component/Dialog"], function (require, exports, Button_1, Component_1, IComponent_1, TranslationImpl_1, Dialog_1) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.BETTER_CRAFTING_DIALOG_DESCRIPTION = void 0;
    exports.BETTER_CRAFTING_DIALOG_DESCRIPTION = {
        minResolution: { x: 280, y: 200 },
        size: { x: 40, y: 60 },
        edges: "center",
        saveOpen: false,
    };
    class BetterCraftingDialogShell extends Dialog_1.default {
        constructor(id) {
            super(id);
            this.normalSwitch = new Button_1.default();
            this.bulkSwitch = new Button_1.default();
            this.title = "";
            this.classes.add("better-crafting-dialog");
            for (const view of ["normal", "bulk", "dismantle"]) {
                this.addPanel(view).classes.remove("scrollable", "overflow-y-scroll");
            }
            this.normalSwitch.classes.add("bc-mode-switch");
            this.normalSwitch.setText(TranslationImpl_1.default.generator("Normal Crafting"));
            this.normalSwitch.event.subscribe("activate", () => this.onSelectTab?.("normal"));
            this.bulkSwitch.classes.add("bc-mode-switch");
            this.bulkSwitch.setText(TranslationImpl_1.default.generator("Bulk Crafting"));
            this.bulkSwitch.event.subscribe("activate", () => this.onSelectTab?.("bulk"));
            new Component_1.default()
                .classes.add("bc-mode-switches")
                .append(this.normalSwitch, this.bulkSwitch)
                .appendTo(this.header, IComponent_1.AppendStrategy.after(this.header.iconsLeft));
            this.event.subscribe("load", () => {
                this.resetIfOffScreen();
                this.applyTitle();
            });
        }
        resetIfOffScreen() {
            if (Object.values(this.edges).some(edge => edge < 0 || edge > 100)) {
                this.resetSizeAndPosition();
            }
        }
        getName() {
            return undefined;
        }
        setTabHandler(handler) {
            this.onSelectTab = handler;
        }
        getViewPanel(view) {
            return this.getPanel(view);
        }
        getFooterContent() {
            return this.footer.content;
        }
        showView(view, title) {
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
        applyTitle() {
            this.header.setText(TranslationImpl_1.default.generator(this.title));
        }
    }
    exports.default = BetterCraftingDialogShell;
});
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiQmV0dGVyQ3JhZnRpbmdEaWFsb2dTaGVsbC5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIkJldHRlckNyYWZ0aW5nRGlhbG9nU2hlbGwudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7OztJQVVhLFFBQUEsa0NBQWtDLEdBQThCO1FBQ3pFLGFBQWEsRUFBRSxFQUFFLENBQUMsRUFBRSxHQUFHLEVBQUUsQ0FBQyxFQUFFLEdBQUcsRUFBRTtRQUNqQyxJQUFJLEVBQUUsRUFBRSxDQUFDLEVBQUUsRUFBRSxFQUFFLENBQUMsRUFBRSxFQUFFLEVBQUU7UUFDdEIsS0FBSyxFQUFFLFFBQVE7UUFFZixRQUFRLEVBQUUsS0FBSztLQUNsQixDQUFDO0lBT0YsTUFBcUIseUJBQTBCLFNBQVEsZ0JBQU07UUFNekQsWUFBbUIsRUFBWTtZQUMzQixLQUFLLENBQUMsRUFBRSxDQUFDLENBQUM7WUFORyxpQkFBWSxHQUFHLElBQUksZ0JBQU0sRUFBRSxDQUFDO1lBQzVCLGVBQVUsR0FBRyxJQUFJLGdCQUFNLEVBQUUsQ0FBQztZQUNuQyxVQUFLLEdBQUcsRUFBRSxDQUFDO1lBS2YsSUFBSSxDQUFDLE9BQU8sQ0FBQyxHQUFHLENBQUMsd0JBQXdCLENBQUMsQ0FBQztZQUczQyxLQUFLLE1BQU0sSUFBSSxJQUFJLENBQUMsUUFBUSxFQUFFLE1BQU0sRUFBRSxXQUFXLENBQVUsRUFBRSxDQUFDO2dCQUMxRCxJQUFJLENBQUMsUUFBUSxDQUFDLElBQUksQ0FBQyxDQUFDLE9BQU8sQ0FBQyxNQUFNLENBQUMsWUFBWSxFQUFFLG1CQUFtQixDQUFDLENBQUM7WUFDMUUsQ0FBQztZQUVELElBQUksQ0FBQyxZQUFZLENBQUMsT0FBTyxDQUFDLEdBQUcsQ0FBQyxnQkFBZ0IsQ0FBQyxDQUFDO1lBQ2hELElBQUksQ0FBQyxZQUFZLENBQUMsT0FBTyxDQUFDLHlCQUFlLENBQUMsU0FBUyxDQUFDLGlCQUFpQixDQUFDLENBQUMsQ0FBQztZQUN4RSxJQUFJLENBQUMsWUFBWSxDQUFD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