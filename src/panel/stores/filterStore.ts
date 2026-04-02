import { create } from "zustand";

export interface FilterRule {
  id: string;
  pattern: string;
  type: "whitelist" | "blacklist";
}

interface FilterState {
  rules: FilterRule[];
  addRule: (pattern: string, type: FilterRule["type"]) => void;
  removeRule: (id: string) => void;
  loadFromStorage: () => Promise<void>;
}

function persistRules(rules: FilterRule[]) {
  try {
    chrome.storage.local.set({ pontxFilterRules: JSON.stringify(rules) });
  } catch {
    localStorage.setItem("pontxFilterRules", JSON.stringify(rules));
  }
}

/**
 * Match a hostname against a glob pattern.
 * Supports `*` as wildcard for any characters and `*.` prefix for subdomain matching.
 * Examples: `*.aliyun-inc.com` matches `api.aliyun-inc.com` and `a.b.aliyun-inc.com`
 */
export function matchHostPattern(pattern: string, hostname: string): boolean {
  // Convert glob to regex: escape dots, replace * with .*
  const regexStr = pattern
    .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
    .replace(/\*/g, ".*");
  return new RegExp("^" + regexStr + "$", "i").test(hostname);
}

export function shouldCaptureUrl(url: string, rules: FilterRule[]): boolean {
  if (rules.length === 0) return true;

  let hostname: string;
  try {
    hostname = new URL(url).hostname;
  } catch {
    return true;
  }

  const whitelistRules = rules.filter((r) => r.type === "whitelist");
  const blacklistRules = rules.filter((r) => r.type === "blacklist");

  // If whitelist rules exist, URL must match at least one
  if (whitelistRules.length > 0) {
    const whitelisted = whitelistRules.some((r) =>
      matchHostPattern(r.pattern, hostname)
    );
    if (!whitelisted) return false;
  }

  // If blacklist rules exist, URL must not match any
  if (blacklistRules.length > 0) {
    const blacklisted = blacklistRules.some((r) =>
      matchHostPattern(r.pattern, hostname)
    );
    if (blacklisted) return false;
  }

  return true;
}

let ruleIdCounter = 0;

export const useFilterStore = create<FilterState>((set) => ({
  rules: [],
  addRule: (pattern, type) =>
    set((s) => {
      const newRules = [
        ...s.rules,
        { id: `rule-${++ruleIdCounter}-${Date.now()}`, pattern, type },
      ];
      persistRules(newRules);
      return { rules: newRules };
    }),
  removeRule: (id) =>
    set((s) => {
      const newRules = s.rules.filter((r) => r.id !== id);
      persistRules(newRules);
      return { rules: newRules };
    }),
  loadFromStorage: async () => {
    try {
      const result = await chrome.storage.local.get("pontxFilterRules");
      if (result.pontxFilterRules) {
        const rules: FilterRule[] = JSON.parse(
          result.pontxFilterRules as string
        );
        set({ rules });
      }
    } catch {
      const raw = localStorage.getItem("pontxFilterRules");
      if (raw) {
        set({ rules: JSON.parse(raw) });
      }
    }
  },
}));
