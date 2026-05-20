"use client";

import dynamic from "next/dynamic";

const Monaco = dynamic(() => import("@monaco-editor/react").then((m) => m.default), {
  ssr: false,
  loading: () => (
    <div className="h-64 w-full rounded-md border bg-muted/30 animate-pulse" />
  ),
});

export function KqlEditor({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="rounded-md border overflow-hidden">
      <Monaco
        height="280px"
        defaultLanguage="kusto"
        theme="vs-dark"
        value={value}
        onChange={(v) => onChange(v ?? "")}
        options={{
          minimap: { enabled: false },
          fontSize: 13,
          lineNumbers: "on",
          scrollBeyondLastLine: false,
          renderLineHighlight: "line",
          tabSize: 2,
          wordWrap: "on",
        }}
      />
    </div>
  );
}
