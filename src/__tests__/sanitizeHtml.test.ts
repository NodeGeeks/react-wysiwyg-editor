import { sanitizeHtml } from "../utils/sanitizeHtml";
import { applyBindingsToElement, processBindings, resolveBinding } from "../utils/bindings";

describe("sanitizeHtml", () => {
    it("removes script tags and their contents", () => {
        const result = sanitizeHtml("<p>Hello<script>alert(1)</script>World</p>");
        expect(result).not.toContain("<script");
        expect(result).not.toContain("alert(1)");
        expect(result).toContain("Hello");
        expect(result).toContain("World");
    });

    it("blocks javascript URLs", () => {
        const result = sanitizeHtml("<a href=\"javascript:alert(1)\">x</a>");
        expect(result).not.toContain("javascript:");
        expect(result).toContain("<a");
    });

    it("allows https links and adds noopener for _blank", () => {
        const result = sanitizeHtml("<a href=\"https://example.com\" target=\"_blank\">x</a>");
        expect(result).toContain("href=\"https://example.com\"");
        expect(result).toContain("rel=\"noopener noreferrer\"");
    });

    it("strips unsafe styles", () => {
        const result = sanitizeHtml("<span style=\"color:red; expression(alert(1))\">x</span>");
        expect(result).not.toContain("expression(");
    });

    it("preserves allowed formatting", () => {
        const result = sanitizeHtml("<p><strong>Bold</strong> and <em>italic</em></p>");
        expect(result).toContain("<strong>Bold</strong>");
        expect(result).toContain("<em>italic</em>");
    });
});

describe("bindings", () => {
    it("resolves nested paths", () => {
        expect(resolveBinding({ user: { name: "Ada" } }, "user.name")).toBe("Ada");
        expect(resolveBinding({ user: { name: "Ada" } }, "user.missing")).toBeUndefined();
    });

    it("processes template tokens", () => {
        const html = processBindings("Hello {{user.name}}!", { user: { name: "Ada" } });
        expect(html).toContain("data-binding=\"user.name\"");
        expect(html).toContain("Ada");
    });

    it("updates binding spans in place", () => {
        document.body.innerHTML = processBindings("Hi {{name}}", { name: "One" });
        applyBindingsToElement(document.body, { name: "Two" });
        expect(document.body.textContent).toContain("Two");
    });
});
