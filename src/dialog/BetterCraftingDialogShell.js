define(["require", "exports", "@wayward/game/ui/component/Button", "@wayward/game/language/impl/TranslationImpl", "@wayward/game/ui/screen/screens/game/component/Dialog"], function (require, exports, Button_1, TranslationImpl_1, Dialog_1) {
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
            this.header.iconsLeft.append(this.normalSwitch, this.bulkSwitch);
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiQmV0dGVyQ3JhZnRpbmdEaWFsb2dTaGVsbC5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIkJldHRlckNyYWZ0aW5nRGlhbG9nU2hlbGwudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7OztJQVNhLFFBQUEsa0NBQWtDLEdBQThCO1FBQ3pFLGFBQWEsRUFBRSxFQUFFLENBQUMsRUFBRSxHQUFHLEVBQUUsQ0FBQyxFQUFFLEdBQUcsRUFBRTtRQUNqQyxJQUFJLEVBQUUsRUFBRSxDQUFDLEVBQUUsRUFBRSxFQUFFLENBQUMsRUFBRSxFQUFFLEVBQUU7UUFDdEIsS0FBSyxFQUFFLFFBQVE7UUFFZixRQUFRLEVBQUUsS0FBSztLQUNsQixDQUFDO0lBT0YsTUFBcUIseUJBQTBCLFNBQVEsZ0JBQU07UUFNekQsWUFBbUIsRUFBWTtZQUMzQixLQUFLLENBQUMsRUFBRSxDQUFDLENBQUM7WUFORyxpQkFBWSxHQUFHLElBQUksZ0JBQU0sRUFBRSxDQUFDO1lBQzVCLGVBQVUsR0FBRyxJQUFJLGdCQUFNLEVBQUUsQ0FBQztZQUNuQyxVQUFLLEdBQUcsRUFBRSxDQUFDO1lBS2YsSUFBSSxDQUFDLE9BQU8sQ0FBQyxHQUFHLENBQUMsd0JBQXdCLENBQUMsQ0FBQztZQUczQyxLQUFLLE1BQU0sSUFBSSxJQUFJLENBQUMsUUFBUSxFQUFFLE1BQU0sRUFBRSxXQUFXLENBQVUsRUFBRSxDQUFDO2dCQUMxRCxJQUFJLENBQUMsUUFBUSxDQUFDLElBQUksQ0FBQyxDQUFDLE9BQU8sQ0FBQyxNQUFNLENBQUMsWUFBWSxFQUFFLG1CQUFtQixDQUFDLENBQUM7WUFDMUUsQ0FBQztZQUVELElBQUksQ0FBQyxZQUFZLENBQUMsT0FBTyxDQUFDLEdBQUcsQ0FBQyxnQkFBZ0IsQ0FBQyxDQUFDO1lBQ2hELElBQUksQ0FBQyxZQUFZLENBQUMsT0FBTyxDQUFDLHlCQUFlLENBQUMsU0FBUyxDQUFDLGlCQUFpQixDQUFDLENBQUMsQ0FBQztZQUN4RSxJQUFJLENBQUMsWUFBWSxDQUFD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