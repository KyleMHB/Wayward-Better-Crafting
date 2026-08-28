export declare function isolateTextInputKeyboardEvent(event: Pick<Event, "stopPropagation">): void;
export declare function bindTextInputIsolation(input: HTMLInputElement): () => void;
