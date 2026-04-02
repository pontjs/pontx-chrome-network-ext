import { create } from "zustand";
import type { CapturedRequest } from "../../shared/types";

interface RequestState {
  requests: CapturedRequest[];
  selectedId: string | null;
  recording: boolean;
  filterText: string;
  addRequest: (req: CapturedRequest) => void;
  clearRequests: () => void;
  selectRequest: (id: string | null) => void;
  setRecording: (val: boolean) => void;
  setFilterText: (text: string) => void;
  rematchAll: (
    matcher: (method: string, url: string) => CapturedRequest["matchedApi"]
  ) => void;
}

export const useRequestStore = create<RequestState>((set) => ({
  requests: [],
  selectedId: null,
  recording: true,
  filterText: "",
  addRequest: (req) =>
    set((s) => ({ requests: [...s.requests.slice(-999), req] })),
  clearRequests: () => set({ requests: [], selectedId: null }),
  selectRequest: (id) => set({ selectedId: id }),
  setRecording: (val) => set({ recording: val }),
  setFilterText: (text) => set({ filterText: text }),
  rematchAll: (matcher) =>
    set((s) => ({
      requests: s.requests.map((r) => ({
        ...r,
        matchedApi: matcher(r.method, r.url) ?? r.matchedApi,
      })),
    })),
}));
