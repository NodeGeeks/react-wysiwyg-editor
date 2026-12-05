/**
 * Curated language list similar to Google Docs' code-block picker:
 * popular, readable labels, stable Prism language ids.
 */
export interface CodeLanguage {
    id: string;
    label: string;
}

export const CODE_LANGUAGES: CodeLanguage[] = [
    { id: "plaintext", label: "Plain text" },
    { id: "bash", label: "Bash" },
    { id: "c", label: "C" },
    { id: "cpp", label: "C++" },
    { id: "csharp", label: "C#" },
    { id: "css", label: "CSS" },
    { id: "go", label: "Go" },
    { id: "html", label: "HTML" },
    { id: "java", label: "Java" },
    { id: "javascript", label: "JavaScript" },
    { id: "json", label: "JSON" },
    { id: "kotlin", label: "Kotlin" },
    { id: "php", label: "PHP" },
    { id: "python", label: "Python" },
    { id: "ruby", label: "Ruby" },
    { id: "rust", label: "Rust" },
    { id: "sql", label: "SQL" },
    { id: "swift", label: "Swift" },
    { id: "typescript", label: "TypeScript" },
    { id: "xml", label: "XML" },
    { id: "yaml", label: "YAML" },
];

export const DEFAULT_CODE_LANGUAGE = "plaintext";

export function isSupportedCodeLanguage(id: string): boolean {
    return CODE_LANGUAGES.some((language) => language.id === id);
}

export function getCodeLanguageLabel(id: string): string {
    return CODE_LANGUAGES.find((language) => language.id === id)?.label || "Plain text";
}
