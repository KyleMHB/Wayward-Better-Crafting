define(["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.bindPanelRowTooltip = bindPanelRowTooltip;
    exports.renderRemainingUsesHint = renderRemainingUsesHint;
    exports.closePanelSession = closePanelSession;
    function bindPanelRowTooltip(row, item, displayName, binding, options) {
        row.addEventListener("mouseenter", event => {
            const hovered = { item, displayName, mouseX: event.clientX, mouseY: event.clientY };
            binding.setHovered(hovered);
            options?.onEnter?.(event);
            if (binding.isHotkeyHeld())
                binding.show(item, displayName, event.clientX, event.clientY);
        });
        row.addEventListener("mousemove", event => {
            binding.setHovered({ item, displayName, mouseX: event.clientX, mouseY: event.clientY });
            if (binding.isHotkeyHeld() && binding.isVisible())
                binding.move(event.clientX, event.clientY);
        });
        row.addEventListener("mouseleave", () => {
            binding.setHovered(undefined);
            binding.hide();
            options?.onLeave?.();
        });
    }
    function renderRemainingUsesHint(parent, text, createElement) {
        if (!text)
            return false;
        const hint = createElement();
        hint.style.cssText = "color:#7a6850;font-size:0.8em;margin-left:6px;white-space:nowrap;";
        hint.textContent = text;
        parent.appendChild(hint);
        return true;
    }
    function closePanelSession(binding) {
        binding.abortActive();
        binding.notifyHide();
        binding.stopWatching();
        binding.resetSession();
        binding.resetSafety();
        binding.resetHelp();
        binding.resetMode();
    }
});
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiUGFuZWxSdW50aW1lQmluZGluZ3MuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyJQYW5lbFJ1bnRpbWVCaW5kaW5ncy50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7SUFhQSxrREFzQkM7SUFPRCwwREFXQztJQVlELDhDQVFDO0lBNURELFNBQWdCLG1CQUFtQixDQUMvQixHQUFzQixFQUN0QixJQUFXLEVBQ1gsV0FBbUIsRUFDbkIsT0FBb0MsRUFDcEMsT0FBeUU7UUFFekUsR0FBRyxDQUFDLGdCQUFnQixDQUFDLFlBQVksRUFBRSxLQUFLLENBQUMsRUFBRTtZQUN2QyxNQUFNLE9BQU8sR0FBRyxFQUFFLElBQUksRUFBRSxXQUFXLEVBQUUsTUFBTSxFQUFFLEtBQUssQ0FBQyxPQUFPLEVBQUUsTUFBTSxFQUFFLEtBQUssQ0FBQyxPQUFPLEVBQUUsQ0FBQztZQUNwRixPQUFPLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxDQUFDO1lBQzVCLE9BQU8sRUFBRSxPQUFPLEVBQUUsQ0FBQyxLQUFLLENBQUMsQ0FBQztZQUMxQixJQUFJLE9BQU8sQ0FBQyxZQUFZLEVBQUU7Z0JBQUUsT0FBTyxDQUFDLElBQUksQ0FBQyxJQUFJLEVBQUUsV0FBVyxFQUFFLEtBQUssQ0FBQyxPQUFPLEVBQUUsS0FBSyxDQUFDLE9BQU8sQ0FBQyxDQUFDO1FBQzlGLENBQUMsQ0FBQyxDQUFDO1FBQ0gsR0FBRyxDQUFDLGdCQUFnQixDQUFDLFdBQVcsRUFBRSxLQUFLLENBQUMsRUFBRTtZQUN0QyxPQUFPLENBQUMsVUFBVSxDQUFDLEVBQUUsSUFBSSxFQUFFLFdBQVcsRUFBRSxNQUFNLEVBQUUsS0FBSyxDQUFDLE9BQU8sRUFBRSxNQUFNLEVBQUUsS0FBSyxDQUFDLE9BQU8sRUFBRSxDQUFDLENBQUM7WUFDeEYsSUFBSSxPQUFPLENBQUMsWUFBWSxFQUFFLElBQUksT0FBTyxDQUFDLFNBQVMsRUFBRTtnQkFBRSxPQUFPLENBQUMsSUFBSSxDQUFDLEtBQUssQ0FBQyxPQUFPLEVBQUUsS0FBSyxDQUFDLE9BQU8sQ0FBQyxDQUFDO1FBQ2xHLENBQUMsQ0FBQyxDQUFDO1FBQ0gsR0FBRyxDQUFDLGdCQUFnQixDQUFDLFlBQVksRUFBRSxHQUFHLEVBQUU7WUFDcEMsT0FBTyxDQUFDLFVBQVUsQ0FBQyxTQUFTLENBQUMsQ0FBQztZQUM5QixPQUFPLENBQUMsSUFBSSxFQUFFLENBQUM7WUFDZixPQUFPLEVBQUUsT0FBTyxFQUFFLEVBQUUsQ0FBQztRQUN6QixDQUFDLENBQUMsQ0FBQztJQUNQLENBQUM7SUFPRCxTQUFnQix1QkFBdUIsQ0FDbkMsTUFBOEMsRUFDOUMsSUFBWSxFQUNaLGFBQWlDO1FBRWpDLElBQUksQ0FBQyxJQUFJO1lBQUUsT0FBTyxLQUFLLENBQUM7UUFDeEIsTUFBTSxJQUFJLEdBQUcsYUFBYSxFQUFFLENBQUM7UUFDN0IsSUFBSSxDQUFDLEtBQUssQ0FBQyxPQUFPLEdBQUcsbUVBQW1FLENBQUM7UUFDekYsSUFBSSxDQUFDLFdBQVcsR0FBRyxJQUFJLENBQUM7UUFDeEIsTUFBTSxDQUFDLFdBQVcsQ0FBQyxJQUFJLENBQUMsQ0FBQztRQUN6QixPQUFPLElBQUksQ0FBQztJQUNoQixDQUFDO0lBWUQsU0FBZ0IsaUJBQWlCLENBQUMsT0FBMkI7UUFDekQsT0FBTyxDQUFDLFdBQVcsRUFBRSxDQUFDO1FBQ3RCLE9BQU8sQ0FBQyxVQUFVLEVBQUUsQ0FBQztRQUNyQixPQUFPLENBQUMsWUFBWSxFQUFFLENBQUM7UUFDdkIsT0FBTyxDQUFDLFlBQVksRUFBRSxDQUFDO1FBQ3ZCLE9BQU8sQ0FBQyxXQUFXLEVBQUUsQ0FBQztRQUN0QixPQUFPLENBQUMsU0FBUyxFQUFFLENBQUM7UUFDcEIsT0FBTyxDQUFDLFNBQVMsRUFBRSxDQUFDO0lBQ3hCLENBQUMifQ==