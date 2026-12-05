import React from "react";
import { CODE_LANGUAGES, getCodeLanguageLabel } from "../utils/codeLanguages";

interface CodeBlockLanguageSelectProps {
    language: string;
    top: number;
    left: number;
    width: number;
    onChange: (language: string) => void;
}

export const CodeBlockLanguageSelect: React.FC<CodeBlockLanguageSelectProps> = ({
    language,
    top,
    left,
    width,
    onChange,
}) => {
    return (
        <div
            className="wysiwyg-code-lang"
            style={{
                top,
                left,
                width: Math.max(width, 160),
            }}
            contentEditable={false}
            onMouseDown={(event) => {
                // Keep editor selection on the code block while opening the menu
                event.preventDefault();
            }}
        >
            <label className="wysiwyg-code-lang__label" htmlFor="wysiwyg-code-lang-select">
                Language
            </label>
            <select
                id="wysiwyg-code-lang-select"
                className="wysiwyg-code-lang__select"
                value={language}
                aria-label="Code block language"
                title={getCodeLanguageLabel(language)}
                onChange={(event) => onChange(event.target.value)}
            >
                {CODE_LANGUAGES.map((item) => (
                    <option key={item.id} value={item.id}>
                        {item.label}
                    </option>
                ))}
            </select>
        </div>
    );
};
