import { normalizeColor, toggleHighlight } from "../utils/highlight";

function select(node: Node): void {
    const range = document.createRange();
    range.selectNodeContents(node);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
}

describe("highlighter colors", () => {
    it("normalizes hex and rgb colors", () => {
        expect(normalizeColor("#fff3a3")).toBe("#fff3a3");
        expect(normalizeColor("rgb(255, 179, 217)")).toBe("#ffb3d9");
    });

    it("removes the highlight when the same marker is applied again", () => {
        const root = document.createElement("div");
        root.innerHTML = "<p>Say <span style=\"background-color: #fff3a3\">hello</span> there</p>";
        document.body.appendChild(root);
        select(root.querySelector("span") as HTMLElement);
        expect(toggleHighlight(root, "#fff3a3")).toBe("removed");
        expect(root.querySelector("span")).toBeNull();
        expect(root.textContent).toBe("Say hello there");
        root.remove();
    });

    it("switches a highlight to a different marker color", () => {
        const root = document.createElement("div");
        root.innerHTML = "<p><span style=\"background-color: rgb(255, 243, 163)\">hello</span></p>";
        document.body.appendChild(root);
        select(root.querySelector("span") as HTMLElement);
        document.execCommand = jest.fn().mockReturnValue(true);
        expect(toggleHighlight(root, "#a8d4ff")).toBe("applied");
        expect(root.querySelector("[style*='background']")).toBeNull();
        expect(document.execCommand).toHaveBeenCalledWith("hiliteColor", false, "#a8d4ff");
        root.remove();
    });
});
