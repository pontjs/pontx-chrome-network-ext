import React from "react";
import { useRequestStore } from "../stores/requestStore";
import { useFilterStore } from "../stores/filterStore";

interface ToolbarProps {
  onImportSpec: () => void;
  onOpenFilter: () => void;
}

export function Toolbar({ onImportSpec, onOpenFilter }: ToolbarProps) {
  const recording = useRequestStore((s) => s.recording);
  const setRecording = useRequestStore((s) => s.setRecording);
  const clearRequests = useRequestStore((s) => s.clearRequests);
  const filterText = useRequestStore((s) => s.filterText);
  const setFilterText = useRequestStore((s) => s.setFilterText);
  const ruleCount = useFilterStore((s) => s.rules.length);

  return (
    <div className="flex items-center gap-2 px-2 py-1 border-b border-[var(--border-color)] bg-[var(--bg-secondary)]">
      <button
        onClick={() => setRecording(!recording)}
        className={`w-7 h-7 rounded flex items-center justify-center text-sm ${
          recording
            ? "bg-red-100 text-red-600 hover:bg-red-200"
            : "bg-gray-100 text-gray-500 hover:bg-gray-200"
        }`}
        title={recording ? "Stop recording" : "Start recording"}
      >
        {recording ? "●" : "○"}
      </button>

      <button
        onClick={clearRequests}
        className="w-7 h-7 rounded bg-gray-100 text-gray-500 hover:bg-gray-200 flex items-center justify-center text-sm"
        title="Clear"
      >
        ⊘
      </button>

      <div className="w-px h-5 bg-[var(--border-color)]" />

      <button
        onClick={onImportSpec}
        className="px-2 py-1 rounded bg-blue-50 text-[var(--accent-blue)] hover:bg-blue-100 text-xs"
      >
        Import Spec
      </button>

      <button
        onClick={onOpenFilter}
        className={`px-2 py-1 rounded text-xs ${
          ruleCount > 0
            ? "bg-green-50 text-green-700 hover:bg-green-100"
            : "bg-gray-50 text-[var(--text-secondary)] hover:bg-gray-100"
        }`}
      >
        Filter Rules{ruleCount > 0 ? ` (${ruleCount})` : ""}
      </button>

      <div className="w-px h-5 bg-[var(--border-color)]" />

      <input
        type="text"
        placeholder="Search..."
        value={filterText}
        onChange={(e) => setFilterText(e.target.value)}
        className="flex-1 px-2 py-1 text-xs border border-[var(--border-color)] rounded bg-white outline-none focus:border-[var(--accent-blue)]"
      />
    </div>
  );
}
