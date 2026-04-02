import React, { useState } from "react";
import { useSpecStore } from "../stores/specStore";
import type { PontxSpec } from "@pontx/spec";

interface SpecManagerProps {
  open: boolean;
  onClose: () => void;
}

export function SpecManager({ open, onClose }: SpecManagerProps) {
  const specs = useSpecStore((s) => s.specs);
  const addSpec = useSpecStore((s) => s.addSpec);
  const removeSpec = useSpecStore((s) => s.removeSpec);
  const [jsonText, setJsonText] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleImport = () => {
    setError(null);
    try {
      const parsed = JSON.parse(jsonText) as PontxSpec;
      if (!parsed.name) {
        setError("Spec must have a 'name' field");
        return;
      }
      if (!parsed.apis || typeof parsed.apis !== "object") {
        setError("Spec must have an 'apis' field");
        return;
      }
      const apiKeys = Object.keys(parsed.apis);
      const sampleApis = apiKeys.slice(0, 5).map((k) => {
        const a = parsed.apis[k];
        return `  ${k}: ${a.method || "?"} ${a.path || "(no path)"}`;
      });
      console.log(
        `[Pontx] Importing spec "${parsed.name}": ${apiKeys.length} APIs\n` +
          `  servers: ${JSON.stringify(parsed.servers?.map((s) => s.url))}\n` +
          `  sample APIs:\n${sampleApis.join("\n")}`
      );
      addSpec(parsed);
      setJsonText("");
      setError(null);
    } catch {
      setError("Invalid JSON format");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-[600px] max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex justify-between items-center px-4 py-3 border-b border-[var(--border-color)]">
          <h2 className="text-sm font-semibold">Manage PontxSpec</h2>
          <button
            onClick={onClose}
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-lg"
          >
            ×
          </button>
        </div>

        {/* Body */}
        <div className="p-4 overflow-auto flex-1 space-y-4">
          {/* Loaded specs */}
          <div>
            <h3 className="text-xs font-medium text-[var(--text-secondary)] mb-2 uppercase tracking-wide">
              Loaded Specs ({specs.length})
            </h3>
            {specs.length === 0 ? (
              <div className="text-xs text-[var(--text-secondary)] py-2">
                No specs loaded
              </div>
            ) : (
              <div className="space-y-1">
                {specs.map((sp) => (
                  <div
                    key={sp.name}
                    className="flex justify-between items-center px-3 py-2 bg-gray-50 rounded text-xs"
                  >
                    <div>
                      <span className="font-medium">{sp.name}</span>
                      <span className="ml-2 text-[var(--text-secondary)]">
                        {Object.keys(sp.apis).length} APIs
                      </span>
                    </div>
                    <button
                      onClick={() => removeSpec(sp.name)}
                      className="text-red-400 hover:text-red-600 text-xs"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Import */}
          <div>
            <h3 className="text-xs font-medium text-[var(--text-secondary)] mb-2 uppercase tracking-wide">
              Import Spec (paste JSON)
            </h3>
            <textarea
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              placeholder='Paste PontxSpec JSON here... (must include "name" and "apis" fields)'
              className="w-full h-40 text-xs p-2 border border-[var(--border-color)] rounded font-mono resize-none outline-none focus:border-[var(--accent-blue)]"
            />
            {error && (
              <div className="text-red-500 text-xs mt-1">{error}</div>
            )}
            <button
              onClick={handleImport}
              disabled={!jsonText.trim()}
              className="mt-2 px-3 py-1.5 bg-[var(--accent-blue)] text-white rounded text-xs hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Import
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
