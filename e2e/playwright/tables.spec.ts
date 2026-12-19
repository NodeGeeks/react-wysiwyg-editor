import { expect, test } from "@playwright/test";
import { openPlayground } from "./helpers";

async function insertTable(page: import("@playwright/test").Page, rows: number, columns: number) {
    await page.getByTitle("Insert Table", { exact: true }).click();
    const cells = page.locator(".table-popover-cell");
    await expect(cells).toHaveCount(25);
    const cell = cells.nth((rows - 1) * 5 + (columns - 1));
    await cell.hover();
    await cell.click();
}

test.describe("Tables", () => {
    test("popover highlights the hovered size and inserts that table", async ({ page }) => {
        const editor = await openPlayground(page);
        await editor.click();
        await page.getByTitle("Insert Table", { exact: true }).click();
        await expect(page.locator(".table-popover")).toBeVisible();
        await page.locator(".table-popover-cell").nth(6).hover();
        expect(await page.locator(".table-popover-cell.highlighted").count()).toBeGreaterThan(0);
        await page.locator(".table-popover-cell").nth(6).click();
        await expect(editor.locator("table tr")).toHaveCount(2);
        await expect(editor.locator("table tr").first().locator("td, th")).toHaveCount(2);
    });

    test("clicking outside closes the table popover", async ({ page }) => {
        const editor = await openPlayground(page);
        await page.getByTitle("Insert Table", { exact: true }).click();
        await expect(page.locator(".table-popover")).toBeVisible();
        await page.locator("h1").first().click();
        await expect(page.locator(".table-popover")).toHaveCount(0);
    });

    test("table bar adds and removes rows and columns", async ({ page }) => {
        const editor = await openPlayground(page);
        await editor.click();
        await insertTable(page, 2, 2);
        await editor.locator("table td, table th").first().click();
        const bar = page.getByTestId("table-edit-bar");
        await expect(bar).toBeVisible();

        await bar.getByTitle("Row below").click();
        await expect(editor.locator("table tr")).toHaveCount(3);
        await editor.locator("table td, table th").first().click();
        await bar.getByTitle("Column right").click();
        await expect(editor.locator("table tr").first().locator("td, th")).toHaveCount(3);

        await editor.locator("table td, table th").first().click();
        await bar.getByTitle("Delete row").click();
        await expect(editor.locator("table tr")).toHaveCount(2);
        await editor.locator("table td").first().click();
        await editor.locator("table td").first().evaluate((cell) => {
            const range = document.createRange();
            range.selectNodeContents(cell);
            range.collapse(true);
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(range);
            document.dispatchEvent(new Event("selectionchange"));
        });
        await expect(bar).toBeVisible();
        await bar.getByTitle("Delete column").click();
        await expect(editor.locator("table tr").first().locator("td, th")).toHaveCount(2);
    });

    test("header, merge, and split change the cell structure", async ({ page }) => {
        const editor = await openPlayground(page);
        await editor.click();
        await insertTable(page, 2, 2);
        await editor.locator("table td, table th").first().click();
        const bar = page.getByTestId("table-edit-bar");
        await bar.getByTitle("Header row").click();
        await expect(editor.locator("table th").first()).toBeVisible();

        await editor.locator("table th, table td").first().click();
        await bar.getByTitle("Merge right").click();
        await expect(editor.locator("[colspan='2']")).toHaveCount(1);

        await editor.locator("[colspan='2']").click();
        await bar.getByTitle("Split cell").click();
        await expect(editor.locator("[colspan='2']")).toHaveCount(0);
    });
});
