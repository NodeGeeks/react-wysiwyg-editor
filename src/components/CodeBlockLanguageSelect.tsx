import React from "react";
import { CODE_LANGUAGES, getCodeLanguageLabel } from "../utils/codeLanguages";

interface CodeBlockLanguageSelectProps {
    id: string;
    language: string;
    top: number;
    left: number;
    onChange: (language: string) => void;
}

export const CodeBlockLanguageSelect: React.FC<CodeBlockLanguageSelectProps> = ({
    id,
    language,
    top,
    left,
    onChange,
}) => {
    return (
        <div
            className="wysiwyg-code-lang"
            style={{ top, left }}
            contentEditable={false}
            data-testid="code-language-picker"
        >
            <label className="wysiwyg-code-lang__label" htmlFor={id}>
                Language
            </label>
            <select
                id={id}
                className="wysiwyg-code-lang__select"
                value={language}
                aria-label="Code block language"
                title={getCodeLanguageLabel(language)}
                onMouseDown={(event) => event.stopPropagation()}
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
