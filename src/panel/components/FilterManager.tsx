import React, { useState } from "react";
import { useFilterStore, type FilterRule } from "../stores/filterStore";

interface FilterManagerProps {
  open: boolean;
  onClose: () => void;
}

export function FilterManager({ open, onClose }: FilterManagerProps) {
  const rules = useFilterStore((s) => s.rules);
  const addRule = useFilterStore((s) => s.addRule);
  const removeRule = useFilterStore((s) => s.removeRule);
  const [pattern, setPattern] = useState("");
  const [type, setType] = useState<FilterRule["type"]>("whitelist");

  if (!open) return null;

  const handleAdd = () => {
    const trimmed = pattern.trim();
    if (!trimmed) return;
    addRule(trimmed, type);
    setPattern("");
  };

  const whitelistRules = rules.filter((r) => r.type === "whitelist");
  const blacklistRules = rules.filter((r) => r.type === "blacklist");

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-[500px] max-h-[80vh] flex flex-col">
        <div className="flex justify-between items-center px-4 py-3 border-b border-[var(--border-color)]">
          <h2 className="text-sm font-semibold">URL Filter Rules</h2>
          <button
            onClick={onClose}
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-lg"
          >
            ×
          </button>
        </div>

        <div className="p-4 overflow-auto flex-1 space-y-4">
          {/* Add rule */}
          <div>
            <div className="flex gap-2 items-center">
              <select
                value={type}
                onChange={(e) =>
                  setType(e.target.value as FilterRule["type"])
                }
                className="px-2 py-1 text-xs border border-[var(--border-color)] rounded bg-white outline-none"
              >
                <option value="whitelist">Whitelist</option>
                <option value="blacklist">Blacklist</option>
              </select>
              <input
                type="text"
                value={pattern}
                onChange={(e) => setPattern(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                placeholder="*.example.com"
                className="flex-1 px-2 py-1 text-xs border border-[var(--border-color)] rounded bg-white outline-none focus:border-[var(--accent-blue)] font-mono"
              />
              <button
                onClick={handleAdd}
                disabled={!pattern.trim()}
                className="px-3 py-1 bg-[var(--accent-blue)] text-white rounded text-xs hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Add
              </button>
            </div>
            <div className="text-[10px] text-[var(--text-secondary)] mt-1">
              Use <code className="bg-gray-100 px-1 rounded">*</code> as
              wildcard. Example:{" "}
              <code className="bg-gray-100 px-1 rounded">*.aliyun-inc.com</code>
            </div>
          </div>

          {/* Whitelist */}
          <RuleSection
            title="Whitelist"
            description="Only capture requests matching these domains"
            rules={whitelistRules}
            onRemove={removeRule}
            tagColor="bg-green-50 text-green-700"
          />

          {/* Blacklist */}
          <RuleSection
            title="Blacklist"
            description="Never capture requests matching these domains"
            rules={blacklistRules}
            onRemove={removeRule}
            tagColor="bg-red-50 text-red-700"
          />
        </div>
      </div>
    </div>
  );
}

function RuleSection({
  title,
  description,
  rules,
  onRemove,
  tagColor,
}: {
  title: string;
  description: string;
  rules: FilterRule[];
  onRemove: (id: string) => void;
  tagColor: string;
}) {
  return (
    <div>
      <h3 className="text-xs font-medium text-[var(--text-secondary)] mb-1 uppercase tracking-wide">
        {title}
        <span className="ml-1 normal-case font-normal">({rules.length})</span>
      </h3>
      <div className="text-[10px] text-[var(--text-secondary)] mb-2">
        {description}
      </div>
      {rules.length === 0 ? (
        <div className="text-xs text-[var(--text-secondary)] py-1">
          No rules
        </div>
      ) : (
        <div className="space-y-1">
          {rules.map((r) => (
            <div
              key={r.id}
              className="flex justify-between items-center px-3 py-1.5 bg-gray-50 rounded text-xs"
            >
              <span className={`font-mono px-1.5 py-0.5 rounded ${tagColor}`}>
                {r.pattern}
              </span>
              <button
                onClick={() => onRemove(r.id)}
                className="text-red-400 hover:text-red-600 text-xs"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
