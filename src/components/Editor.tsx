"use client";
import Monaco, { loader } from "@monaco-editor/react";
loader.config({ paths: { vs: "/monaco/vs" } });

export default function Editor({ language, value, onChange, height = "100%" }: { language: string; value: string; onChange: (v: string) => void; height?: string }) {
  return <Monaco height={height} language={language} theme="codelegal" value={value} onChange={(v) => onChange(v ?? "")}
    beforeMount={(m) => m.editor.defineTheme("codelegal", { base: "vs-dark", inherit: true, rules: [], colors: { "editor.background": "#0b1c1c", "editor.lineHighlightBackground": "#0f2d2d" } })}
    options={{ fontSize: 14, minimap: { enabled: false }, scrollBeyondLastLine: false, automaticLayout: true, padding: { top: 8 } }} />;
}
