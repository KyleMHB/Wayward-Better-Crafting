define(["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.updateHeldHotkeyState = updateHeldHotkeyState;
    function updateHeldHotkeyState(current, input) {
        if (input.key !== input.configuredKey)
            return current;
        if (input.phase === "up")
            return false;
        return input.editable ? current : true;
    }
});
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiTW9kSG90a2V5SW5wdXQuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyJNb2RIb3RrZXlJbnB1dC50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7SUFRQSxzREFJQztJQUpELFNBQWdCLHFCQUFxQixDQUFDLE9BQWdCLEVBQUUsS0FBc0I7UUFDMUUsSUFBSSxLQUFLLENBQUMsR0FBRyxLQUFLLEtBQUssQ0FBQyxhQUFhO1lBQUUsT0FBTyxPQUFPLENBQUM7UUFDdEQsSUFBSSxLQUFLLENBQUMsS0FBSyxLQUFLLElBQUk7WUFBRSxPQUFPLEtBQUssQ0FBQztRQUN2QyxPQUFPLEtBQUssQ0FBQyxRQUFRLENBQUMsQ0FBQyxDQUFDLE9BQU8sQ0FBQyxDQUFDLENBQUMsSUFBSSxDQUFDO0lBQzNDLENBQUMifQ==