/* eslint-disable @typescript-eslint/no-non-null-assertion */
import "@testing-library/jest-dom";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import React, { useState } from "react";
import { WysiwygEditor } from "../WysiwygEditor";

/**
 * Integration tests for WysiwygEditor
 * These tests verify the full component behavior including toolbar interactions,
 * formatting commands, undo/redo, templates, bindings, table insertion, and more.
 */

// Helper to render editor with defaults
function renderEditor(props: Partial<React.ComponentProps<typeof WysiwygEditor>> = {}) {
    const defaultProps = {
        content: "",
        setContent: jest.fn(),
        ...props,
    };
    const result = render(<WysiwygEditor {...defaultProps} />);
    const editor = screen.getByRole("textbox");
    return { ...result, editor, setContent: defaultProps.setContent };
}

describe("WysiwygEditor Integration Tests", () => {
    beforeEach(() => {
        document.execCommand = jest.fn().mockReturnValue(true);
        document.queryCommandState = jest.fn().mockReturnValue(false);
        window.prompt = jest.fn();
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    // ─── Rendering & Initialization ───────────────────────────────────

    describe("Rendering & Initialization", () => {
        it("renders the editor container with toolbar and editable area", () => {
            const { container } = renderEditor();
            expect(container.querySelector(".wysiwyg-container")).toBeInTheDocument();
            expect(container.querySelector(".nodegeeks-react-wysiwyg-editor")).toBeInTheDocument();
        });

        it("renders with empty content", () => {
            const { editor } = renderEditor({ content: "" });
            expect(editor.innerHTML).toBe("");
        });

        it("renders with HTML content", () => {
            const { editor } = renderEditor({ content: "<p>Hello <strong>World</strong></p>" });
            expect(editor.innerHTML).toBe("<p>Hello <strong>World</strong></p>");
        });

        it("has contentEditable attribute set", () => {
            const { editor } = renderEditor();
            expect(editor).toHaveAttribute("contenteditable", "true");
        });

        it("has correct ARIA attributes for accessibility", () => {
            const { editor } = renderEditor();
            expect(editor).toHaveAttribute("role", "textbox");
            expect(editor).toHaveAttribute("aria-label", "Rich text editor");
            expect(editor).toHaveAttribute("spellcheck", "true");
        });

        it("does not render debug panel by default", () => {
            const { container } = renderEditor();
            expect(container.querySelector(".debug-panel")).not.toBeInTheDocument();
        });

        it("renders debug panel when debug prop is true", () => {
            const { container } = renderEditor({ debug: true });
            expect(container.querySelector(".debug-panel")).toBeInTheDocument();
        });
    });

    // ─── Text Formatting Commands ─────────────────────────────────────

    describe("Text Formatting Commands", () => {
        it("executes bold command when bold button is clicked", () => {
            renderEditor({ content: "Test" });
            fireEvent.click(screen.getByTitle("Bold"));
            expect(document.execCommand).toHaveBeenCalledWith("bold", false, "false");
        });

        it("executes italic command when italic button is clicked", () => {
            renderEditor({ content: "Test" });
            fireEvent.click(screen.getByTitle("Italic"));
            expect(document.execCommand).toHaveBeenCalledWith("italic", false, "false");
        });

        it("executes underline command when underline button is clicked", () => {
            renderEditor({ content: "Test" });
            fireEvent.click(screen.getByTitle("Underline"));
            expect(document.execCommand).toHaveBeenCalledWith("underline", false, "false");
        });
    });

    // ─── Alignment Commands ───────────────────────────────────────────

    describe("Alignment Commands", () => {
        it("executes justifyLeft when align left button is clicked", () => {
            renderEditor({ content: "Test" });
            fireEvent.click(screen.getByTitle("Align Left"));
            expect(document.execCommand).toHaveBeenCalledWith("justifyLeft", false, "false");
        });

        it("executes justifyCenter when align center button is clicked", () => {
            renderEditor({ content: "Test" });
            fireEvent.click(screen.getByTitle("Align Center"));
            expect(document.execCommand).toHaveBeenCalledWith("justifyCenter", false, "false");
        });

        it("executes justifyRight when align right button is clicked", () => {
            renderEditor({ content: "Test" });
            fireEvent.click(screen.getByTitle("Align Right"));
            expect(document.execCommand).toHaveBeenCalledWith("justifyRight", false, "false");
        });
    });

    // ─── List Commands ────────────────────────────────────────────────

    describe("List Commands", () => {
        it("executes insertUnorderedList when bullet list button is clicked", () => {
            renderEditor({ content: "Test" });
            fireEvent.click(screen.getByTitle("Bullet List"));
            expect(document.execCommand).toHaveBeenCalledWith("insertUnorderedList", false, "false");
        });

        it("executes insertOrderedList when numbered list button is clicked", () => {
            renderEditor({ content: "Test" });
            fireEvent.click(screen.getByTitle("Numbered List"));
            expect(document.execCommand).toHaveBeenCalledWith("insertOrderedList", false, "false");
        });
    });

    // ─── Indent / Outdent ─────────────────────────────────────────────

    describe("Indent / Outdent Commands", () => {
        it("executes indent command when increase indent button is clicked", () => {
            renderEditor({ content: "Test" });
            fireEvent.click(screen.getByTitle("Increase Indent"));
            expect(document.execCommand).toHaveBeenCalledWith("indent", false, "false");
        });

        it("executes outdent command when decrease indent button is clicked", () => {
            renderEditor({ content: "Test" });
            fireEvent.click(screen.getByTitle("Decrease Indent"));
            expect(document.execCommand).toHaveBeenCalledWith("outdent", false, "false");
        });
    });

    // ─── Link Insertion ───────────────────────────────────────────────

    describe("Link Insertion", () => {
        it("opens a link popover and inserts the URL", () => {
            renderEditor({ content: "Test" });
            fireEvent.click(screen.getByTitle("Add Link"));
            fireEvent.change(screen.getByLabelText("Link URL"), { target: { value: "https://example.com" } });
            fireEvent.click(screen.getByText("Apply"));
            expect(document.execCommand).toHaveBeenCalledWith(
                "insertHTML",
                false,
                expect.stringContaining("https://example.com")
            );
        });

        it("does not create link when the popover is closed", () => {
            renderEditor({ content: "Test" });
            fireEvent.click(screen.getByTitle("Add Link"));
            fireEvent.click(screen.getByLabelText("Close link"));
            expect(document.execCommand).not.toHaveBeenCalledWith("insertHTML", false, expect.stringContaining("<a"));
        });
    });

    // ─── Image Insertion ──────────────────────────────────────────────

    describe("Image Insertion", () => {
        it("opens an image popover and inserts the image", () => {
            renderEditor({ content: "Test" });
            fireEvent.click(screen.getByTitle("Add Image"));
            fireEvent.change(screen.getByLabelText("Image URL"), { target: { value: "https://example.com/img.png" } });
            fireEvent.change(screen.getByLabelText("Alt text"), { target: { value: "Diagram" } });
            fireEvent.click(screen.getByText("Apply"));
            expect(document.execCommand).toHaveBeenCalledWith(
                "insertHTML",
                false,
                expect.stringContaining("https://example.com/img.png")
            );
        });

        it("posts a chosen file to the assigned upload endpoint", async () => {
            const fetchMock = jest.fn().mockResolvedValue({
                ok: true,
                status: 201,
                headers: { get: () => null },
                text: async () => JSON.stringify({ data: { url: "https://cdn.example/shot.png" } }),
            });
            const originalFetch = global.fetch;
            const originalForm = global.FormData;
            class MemoryForm {
                private pairs: Array<[string, FormDataEntryValue]> = [];
                append(key: string, value: FormDataEntryValue): void {
                    this.pairs.push([key, value]);
                }
                get(key: string): FormDataEntryValue | null {
                    return this.pairs.find(([name]) => name === key)?.[1] ?? null;
                }
            }
            global.fetch = fetchMock as unknown as typeof fetch;
            global.FormData = MemoryForm as unknown as typeof FormData;
            try {
                renderEditor({
                    content: "Test",
                    upload: {
                        endpoint: "https://uploads.example/images",
                        field: "image",
                        headers: { Authorization: "Bearer t" },
                    },
                });
                fireEvent.click(screen.getByTitle("Add Image"));
                const file = new File(["png"], "shot.png", { type: "image/png" });
                fireEvent.change(screen.getByLabelText("Upload file"), { target: { files: [file] } });
                await waitFor(() => {
                    expect(document.execCommand).toHaveBeenCalledWith(
                        "insertHTML",
                        false,
                        expect.stringContaining("https://cdn.example/shot.png")
                    );
                });
                expect(fetchMock).toHaveBeenCalledWith(
                    "https://uploads.example/images",
                    expect.objectContaining({
                        method: "POST",
                        headers: { Authorization: "Bearer t" },
                    })
                );
                const body = fetchMock.mock.calls[0][1].body as FormData;
                expect(body.get("image")).toBe(file);
            } finally {
                global.fetch = originalFetch;
                global.FormData = originalForm;
            }
        });

        it("does not insert image when the popover is closed", () => {
            renderEditor({ content: "Test" });
            fireEvent.click(screen.getByTitle("Add Image"));
            fireEvent.click(screen.getByLabelText("Close image"));
            expect(document.execCommand).not.toHaveBeenCalledWith("insertHTML", false, expect.stringContaining("<img"));
        });
    });

    // ─── Font Size ────────────────────────────────────────────────────

    describe("Font Size", () => {
        it("executes fontSize command when font size is changed", () => {
            renderEditor({ content: "Test" });
            const fontSizeSelect = screen.getByTitle("Font Size");
            fireEvent.change(fontSizeSelect, { target: { value: "24px" } });
            // handleFontSize parses "24px" → parseInt("24px") = 24, Math.floor(24/4) = 6
            expect(document.execCommand).toHaveBeenCalledWith("fontSize", false, "6");
        });
    });

    // ─── Font Family ──────────────────────────────────────────────────

    describe("Font Family", () => {
        it("executes fontName command when font family is changed", () => {
            renderEditor({ content: "Test" });
            const fontFamilySelect = screen.getByTitle("Font Family");
            fireEvent.change(fontFamilySelect, { target: { value: "Georgia" } });
            expect(document.execCommand).toHaveBeenCalledWith("fontName", false, "Georgia");
        });
    });

    // ─── Color Picker ─────────────────────────────────────────────────

    describe("Color Picker", () => {
        it("applies text color when the picker closes, not while it is dragged", () => {
            renderEditor({ content: "Test" });
            const colorInput = screen.getByTitle("Text Color");
            fireEvent.input(colorInput, { target: { value: "#00ff00" } });
            expect(document.execCommand).not.toHaveBeenCalledWith("foreColor", false, "#00ff00");
            fireEvent.change(colorInput, { target: { value: "#ff0000" } });
            expect(document.execCommand).toHaveBeenCalledWith("foreColor", false, "#ff0000");
            expect(document.execCommand).toHaveBeenCalledTimes(1);
        });

        it("applies the selected highlighter color and offers marker swatches", () => {
            renderEditor({ content: "Test" });
            expect(screen.queryByTestId("highlight-input")).toBeNull();
            fireEvent.click(screen.getByTitle("Pink highlight"));
            expect(document.execCommand).toHaveBeenCalledWith("hiliteColor", false, "#ffb3d9");
        });
    });

    // ─── Undo / Redo ──────────────────────────────────────────────────

    describe("Undo / Redo", () => {
        it("undo reverts to previous content", () => {
            const setContent = jest.fn();
            const { editor } = renderEditor({ content: "First", setContent });

            // Make a change to create history
            fireEvent.input(editor, { target: { innerHTML: "Second" } });

            // Click undo
            fireEvent.click(screen.getByTitle("Undo"));

            // setContent should have been called with the original content
            expect(setContent).toHaveBeenCalledWith("First");
        });

        it("redo restores undone content", () => {
            const setContent = jest.fn();
            const { editor } = renderEditor({ content: "First", setContent });

            // Make a change
            fireEvent.input(editor, { target: { innerHTML: "Second" } });

            // Undo
            fireEvent.click(screen.getByTitle("Undo"));

            // Redo
            fireEvent.click(screen.getByTitle("Redo"));

            expect(setContent).toHaveBeenCalledWith("Second");
        });

        it("undo does nothing when at beginning of history", () => {
            const setContent = jest.fn();
            renderEditor({ content: "Only", setContent });

            // Clear initial calls
            setContent.mockClear();

            fireEvent.click(screen.getByTitle("Undo"));

            // setContent should not have been called again for undo
            expect(setContent).not.toHaveBeenCalled();
        });

        it("redo does nothing when at end of history", () => {
            const setContent = jest.fn();
            renderEditor({ content: "Only", setContent });

            setContent.mockClear();

            fireEvent.click(screen.getByTitle("Redo"));

            expect(setContent).not.toHaveBeenCalled();
        });
    });

    // ─── Template System ──────────────────────────────────────────────

    describe("Template System", () => {
        const templates = [
            { name: "Welcome", content: "<h1>Welcome!</h1>" },
            { name: "Newsletter", content: "<h2>{{title}}</h2><p>{{body}}</p>" },
        ];

        it("renders template button when templates are provided", () => {
            renderEditor({ templates });
            expect(screen.getByTitle("Template")).toBeInTheDocument();
        });

        it("applies template content when a template is selected", () => {
            const setContent = jest.fn();
            renderEditor({ templates, setContent });

            fireEvent.click(screen.getByTitle("Template"));
            fireEvent.change(screen.getByRole("listbox"), { target: { value: "Welcome" } });

            expect(setContent).toHaveBeenCalledWith("<h1>Welcome!</h1>");
        });

        it("processes bindings in template content", () => {
            const setContent = jest.fn();
            const bindings = { title: "News", body: "Content here" };
            renderEditor({ templates, setContent, bindings });

            fireEvent.click(screen.getByTitle("Template"));
            fireEvent.change(screen.getByRole("listbox"), { target: { value: "Newsletter" } });

            expect(setContent).toHaveBeenCalledWith(
                "<h2><span class=\"template-binding wysiwyg-chip\" data-binding=\"title\" contenteditable=\"false\">News</span></h2><p><span class=\"template-binding wysiwyg-chip\" data-binding=\"body\" contenteditable=\"false\">Content here</span></p>"
            );
        });

        it("template button is always rendered in toolbar", () => {
            renderEditor({ templates: [] });
            // Template control is hidden when no templates are provided
            expect(screen.queryByTitle("Template")).not.toBeInTheDocument();
        });
    });

    // ─── Data Binding System ──────────────────────────────────────────

    describe("Data Binding System", () => {
        it("processes simple bindings in content", () => {
            const { editor } = renderEditor({
                content: "Hello {{name}}!",
                bindings: { name: "Alice" },
            });
            expect(editor.innerHTML).toContain("Alice");
            expect(editor.querySelector("[data-binding=\"name\"]")).toBeInTheDocument();
        });

        it("processes deeply nested bindings", () => {
            const { editor } = renderEditor({
                content: "{{user.profile.name}}",
                bindings: { user: { profile: { name: "Deep Value" } } },
            });
            expect(editor.innerHTML).toContain("Deep Value");
            expect(editor.querySelector("[data-binding=\"user.profile.name\"]")).toBeInTheDocument();
        });

        it("preserves binding placeholder when value is undefined", () => {
            const { editor } = renderEditor({
                content: "Hello {{missing}}!",
                bindings: {},
            });
            expect(editor.innerHTML).toContain("{{missing}}");
        });

        it("updates binding values reactively", () => {
            let setBindingsRef: React.Dispatch<React.SetStateAction<Record<string, string>>> | null = null;

            const TestComponent = () => {
                const [bindings, setBindings] = useState<Record<string, string>>({ name: "Alice" });
                setBindingsRef = setBindings;
                return (
                    <WysiwygEditor
                        content="Hello {{name}}!"
                        setContent={() => undefined}
                        bindings={bindings}
                    />
                );
            };

            render(<TestComponent />);
            const editor = screen.getByRole("textbox");

            expect(editor.innerHTML).toContain("Alice");

            act(() => {
                setBindingsRef!({ name: "Bob" });
            });

            expect(editor.innerHTML).toContain("Bob");
        });

        it("handles multiple bindings in the same content", () => {
            const { editor } = renderEditor({
                content: "{{first}} and {{second}}",
                bindings: { first: "A", second: "B" },
            });
            expect(editor.innerHTML).toContain("A");
            expect(editor.innerHTML).toContain("B");
        });

        it("handles empty content gracefully", () => {
            const { editor } = renderEditor({
                content: "",
                bindings: { name: "Test" },
            });
            expect(editor.innerHTML).toBe("");
        });
    });

    // ─── Table Popover ────────────────────────────────────────────────

    describe("Table Popover", () => {
        it("opens table popover when table button is clicked", () => {
            renderEditor({ content: "Test" });
            fireEvent.click(screen.getByTitle("Insert Table"));
            expect(screen.getByText("Border Color:")).toBeInTheDocument();
            expect(screen.getByText("Cell Padding:")).toBeInTheDocument();
        });

        it("closes table popover when clicking outside", async () => {
            renderEditor({ content: "Test" });
            fireEvent.click(screen.getByTitle("Insert Table"));
            expect(screen.getByText("Border Color:")).toBeInTheDocument();

            fireEvent.mouseDown(document);
            await waitFor(() => {
                expect(screen.queryByText("Border Color:")).not.toBeInTheDocument();
            });
        });

        it("renders a 5x5 grid of cells in the popover", () => {
            const { container } = renderEditor({ content: "Test" });
            fireEvent.click(screen.getByTitle("Insert Table"));
            const cells = container.querySelectorAll(".table-popover-cell");
            expect(cells.length).toBe(25); // 5x5 grid
        });

        it("highlights cells on hover", () => {
            const { container } = renderEditor({ content: "Test" });
            fireEvent.click(screen.getByTitle("Insert Table"));

            const cells = container.querySelectorAll(".table-popover-cell");
            // Hover over cell at position (1,1) — should highlight a 2x2 area
            fireEvent.mouseOver(cells[6]); // row 1, col 1

            const highlighted = container.querySelectorAll(".table-popover-cell.highlighted");
            expect(highlighted.length).toBeGreaterThan(0);
        });
    });

    // ─── Content Change Handling ──────────────────────────────────────

    describe("Content Change Handling", () => {
        it("calls setContent on every input event", () => {
            const setContent = jest.fn();
            const { editor } = renderEditor({ content: "Start", setContent });

            setContent.mockClear();
            fireEvent.input(editor, { target: { innerHTML: "Changed" } });
            expect(setContent).toHaveBeenCalledWith("Changed");
        });

        it("saves content to history on input", () => {
            const setContent = jest.fn();
            const { editor } = renderEditor({ content: "Start", setContent });

            fireEvent.input(editor, { target: { innerHTML: "Edit 1" } });
            fireEvent.input(editor, { target: { innerHTML: "Edit 2" } });

            // Undo twice should go back to start
            fireEvent.click(screen.getByTitle("Undo"));
            fireEvent.click(screen.getByTitle("Undo"));

            expect(setContent).toHaveBeenCalledWith("Start");
        });
    });

    // ─── Debug Panel ──────────────────────────────────────────────────

    describe("Debug Panel", () => {
        it("shows selection debug info when debug is enabled", () => {
            renderEditor({ content: "Test", debug: true });
            expect(screen.getByText("Selection Debug Info")).toBeInTheDocument();
            expect(screen.getByText("Is Collapsed:")).toBeInTheDocument();
            expect(screen.getByText("Start Position:")).toBeInTheDocument();
            expect(screen.getByText("End Position:")).toBeInTheDocument();
            expect(screen.getByText("Selection Length:")).toBeInTheDocument();
        });

        it("shows N/A values when no selection state exists", () => {
            renderEditor({ content: "Test", debug: true });
            const naElements = screen.getAllByText("N/A");
            expect(naElements.length).toBe(4);
        });
    });

    // ─── Edge Cases ───────────────────────────────────────────────────

    describe("Edge Cases", () => {
        it("handles content with special HTML characters", () => {
            const { editor } = renderEditor({ content: "&lt;script&gt;alert('xss')&lt;/script&gt;" });
            expect(editor.innerHTML).toBe("&lt;script&gt;alert('xss')&lt;/script&gt;");
        });

        it("handles very long content", () => {
            const longContent = "A".repeat(10000);
            const { editor } = renderEditor({ content: longContent });
            expect(editor.innerHTML).toBe(longContent);
        });

        it("handles content with unicode characters", () => {
            const { editor } = renderEditor({ content: "Hello 🌍 世界 مرحبا" });
            expect(editor.innerHTML).toBe("Hello 🌍 世界 مرحبا");
        });

        it("handles rapid sequential inputs", () => {
            const setContent = jest.fn();
            const { editor } = renderEditor({ content: "", setContent });

            setContent.mockClear();

            for (let i = 0; i < 20; i++) {
                fireEvent.input(editor, { target: { innerHTML: `Content ${i}` } });
            }

            // Each input triggers setContent once (via handleChange) + once (via saveToHistory calling setContent indirectly)
            // The exact count depends on implementation; just verify it was called for each input
            expect(setContent.mock.calls.length).toBeGreaterThanOrEqual(20);
        });
    });
});
