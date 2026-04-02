import { create } from "zustand";
import type { PontxSpec } from "@pontx/spec";
import { buildMatchIndex, type MatchIndex } from "../../shared/matching";

interface SpecState {
  specs: PontxSpec[];
  matchIndex: MatchIndex;
  addSpec: (spec: PontxSpec) => void;
  removeSpec: (specName: string) => void;
  loadFromStorage: () => Promise<void>;
}

function rebuildIndex(specs: PontxSpec[]): MatchIndex {
  return buildMatchIndex(specs);
}

function persistSpecs(specs: PontxSpec[]) {
  try {
    chrome.storage.local.set({ pontxSpecs: JSON.stringify(specs) });
  } catch {
    // Fallback for non-extension environment
    localStorage.setItem("pontxSpecs", JSON.stringify(specs));
  }
}

export const useSpecStore = create<SpecState>((set) => ({
  specs: [],
  matchIndex: { routes: [] },
  addSpec: (spec) =>
    set((s) => {
      // Replace if same name exists
      const filtered = s.specs.filter((sp) => sp.name !== spec.name);
      const newSpecs = [...filtered, spec];
      persistSpecs(newSpecs);
      return { specs: newSpecs, matchIndex: rebuildIndex(newSpecs) };
    }),
  removeSpec: (specName) =>
    set((s) => {
      const newSpecs = s.specs.filter((sp) => sp.name !== specName);
      persistSpecs(newSpecs);
      return { specs: newSpecs, matchIndex: rebuildIndex(newSpecs) };
    }),
  loadFromStorage: async () => {
    try {
      const result = await chrome.storage.local.get("pontxSpecs");
      if (result.pontxSpecs) {
        const specs: PontxSpec[] = JSON.parse(result.pontxSpecs as string);
        set({ specs, matchIndex: rebuildIndex(specs) });
      }
    } catch {
      // Fallback for non-extension environment
      const raw = localStorage.getItem("pontxSpecs");
      if (raw) {
        const specs: PontxSpec[] = JSON.parse(raw);
        set({ specs, matchIndex: rebuildIndex(specs) });
      }
    }
  },
}));
