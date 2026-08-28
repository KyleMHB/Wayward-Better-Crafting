export function isolateTextInputKeyboardEvent(event: Pick<Event, "stopPropagation">): void {
    event.stopPropagation();
}

export function bindTextInputIsolation(input: HTMLInputElement): () => void {
    const isolate = (event: KeyboardEvent) => isolateTextInputKeyboardEvent(event);
    input.addEventListener("keydown", isolate);
    input.addEventListener("keyup", isolate);
    input.addEventListener("keypress", isolate);
    return () => {
        input.removeEventListener("keydown", isolate);
        input.removeEventListener("keyup", isolate);
        input.removeEventListener("keypress", isolate);
    };
}
