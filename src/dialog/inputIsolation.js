define(["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.isolateTextInputKeyboardEvent = isolateTextInputKeyboardEvent;
    exports.bindTextInputIsolation = bindTextInputIsolation;
    function isolateTextInputKeyboardEvent(event) {
        event.stopPropagation();
    }
    function bindTextInputIsolation(input) {
        const isolate = (event) => isolateTextInputKeyboardEvent(event);
        input.addEventListener("keydown", isolate);
        input.addEventListener("keyup", isolate);
        input.addEventListener("keypress", isolate);
        return () => {
            input.removeEventListener("keydown", isolate);
            input.removeEventListener("keyup", isolate);
            input.removeEventListener("keypress", isolate);
        };
    }
});
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiaW5wdXRJc29sYXRpb24uanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyJpbnB1dElzb2xhdGlvbi50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7SUFBQSxzRUFFQztJQUVELHdEQVVDO0lBZEQsU0FBZ0IsNkJBQTZCLENBQUMsS0FBcUM7UUFDL0UsS0FBSyxDQUFDLGVBQWUsRUFBRSxDQUFDO0lBQzVCLENBQUM7SUFFRCxTQUFnQixzQkFBc0IsQ0FBQyxLQUF1QjtRQUMxRCxNQUFNLE9BQU8sR0FBRyxDQUFDLEtBQW9CLEVBQUUsRUFBRSxDQUFDLDZCQUE2QixDQUFDLEtBQUssQ0FBQyxDQUFDO1FBQy9FLEtBQUssQ0FBQyxnQkFBZ0IsQ0FBQyxTQUFTLEVBQUUsT0FBTyxDQUFDLENBQUM7UUFDM0MsS0FBSyxDQUFDLGdCQUFnQixDQUFDLE9BQU8sRUFBRSxPQUFPLENBQUMsQ0FBQztRQUN6QyxLQUFLLENBQUMsZ0JBQWdCLENBQUMsVUFBVSxFQUFFLE9BQU8sQ0FBQyxDQUFDO1FBQzVDLE9BQU8sR0FBRyxFQUFFO1lBQ1IsS0FBSyxDQUFDLG1CQUFtQixDQUFDLFNBQVMsRUFBRSxPQUFPLENBQUMsQ0FBQztZQUM5QyxLQUFLLENBQUMsbUJBQW1CLENBQUMsT0FBTyxFQUFFLE9BQU8sQ0FBQyxDQUFDO1lBQzVDLEtBQUssQ0FBQyxtQkFBbUIsQ0FBQyxVQUFVLEVBQUUsT0FBTyxDQUFDLENBQUM7UUFDbkQsQ0FBQyxDQUFDO0lBQ04sQ0FBQyJ9