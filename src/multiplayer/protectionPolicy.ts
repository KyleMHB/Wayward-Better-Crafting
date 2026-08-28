export function isProtectedSelectionAllowed(isProtected: boolean, allowProtectedItems: boolean | undefined): boolean {
    return !isProtected || allowProtectedItems === true;
}
