import { expect, Locator, Page } from "@playwright/test";

export const PLAYGROUND = "/wysiwyg-editor";

export async function openPlayground(page: Page): Promise<Locator> {
    await page.goto(PLAYGROUND);
    const editor = page.locator(".nodegeeks-react-wysiwyg-editor");
    await expect(editor).toBeVisible();
    return editor;
}

export async function openDemo(page: Page, tab: string, editorLabel: string): Promise<Locator> {
    await page.goto("/");
    await page.getByRole("tab", { name: tab }).click();
    const editor = page.getByRole("textbox", { name: editorLabel });
    await expect(editor).toBeVisible();
    return editor;
}

export async function typeIn(editor: Locator, text: string): Promise<void> {
    await editor.click();
    await editor.pressSequentially(text);
}

export async function selectText(editor: Locator, text: string): Promise<void> {
    await editor.evaluate((root, needle) => {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        let node = walker.nextNode();
        while (node) {
            const index = node.textContent?.indexOf(needle) ?? -1;
            if (index >= 0) {
                const range = document.createRange();
                range.setStart(node, index);
                range.setEnd(node, index + needle.length);
                const selection = window.getSelection();
                selection?.removeAllRanges();
                selection?.addRange(range);
                root.dispatchEvent(new Event("mouseup", { bubbles: true }));
                return;
            }
            node = walker.nextNode();
        }
        throw new Error(`Could not find "${needle}" in the editor`);
    }, text);
}

export async function editorHtml(editor: Locator): Promise<string> {
    return editor.innerHTML();
}

export async function paste(editor: Locator, data: { plain?: string; html?: string }): Promise<void> {
    await editor.click();
    await editor.evaluate((root, payload) => {
        const transfer = new DataTransfer();
        if (payload.plain) transfer.setData("text/plain", payload.plain);
        if (payload.html) transfer.setData("text/html", payload.html);
        root.dispatchEvent(new ClipboardEvent("paste", {
            clipboardData: transfer,
            bubbles: true,
            cancelable: true,
        }));
    }, data);
}

export async function placeCaretAtStart(editor: Locator): Promise<void> {
    await editor.evaluate((root) => {
        const range = document.createRange();
        range.selectNodeContents(root);
        range.collapse(true);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
    });
}
