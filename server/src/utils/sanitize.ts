export function sanitizeChatText(input: string): string {
    // minimal: strip angle brackets + control chars
    const noCtrl = input.replace(/[\u0000-\u001F\u007F]/g, "");
    return noCtrl.replace(/[<>]/g, "");
}
