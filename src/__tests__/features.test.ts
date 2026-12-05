import {
    CRM_EDITOR_FEATURES,
    DEFAULT_EDITOR_FEATURES,
    NOTES_EDITOR_FEATURES,
    resolveFeatures,
    TICKET_EDITOR_FEATURES,
} from "../types/EditorFeatures";

describe("editor feature presets", () => {
    it("resolves defaults when no overrides are provided", () => {
        expect(resolveFeatures()).toEqual(DEFAULT_EDITOR_FEATURES);
    });

    it("allows product surfaces to disable heavy controls", () => {
        const ticket = resolveFeatures(TICKET_EDITOR_FEATURES);
        expect(ticket.table).toBe(false);
        expect(ticket.blockquote).toBe(true);
        expect(ticket.codeBlock).toBe(true);

        const notes = resolveFeatures(NOTES_EDITOR_FEATURES);
        expect(notes.image).toBe(false);
        expect(notes.lists).toBe(true);
    });

    it("keeps CRM merge-field tooling enabled", () => {
        const crm = resolveFeatures(CRM_EDITOR_FEATURES);
        expect(crm.variables).toBe(true);
        expect(crm.templates).toBe(true);
    });
});
