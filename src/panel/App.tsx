import React, { useCallback, useEffect, useRef, useState } from "react";
import { Toolbar } from "./components/Toolbar";
import { RequestList } from "./components/RequestList";
import { RequestDetail } from "./components/RequestDetail";
import { SpecManager } from "./components/SpecManager";
import { FilterManager } from "./components/FilterManager";
import { useNetworkCapture } from "./hooks/useNetworkCapture";
import { useRequestStore } from "./stores/requestStore";
import { useSpecStore } from "./stores/specStore";
import { useFilterStore } from "./stores/filterStore";

export function App() {
  const [specManagerOpen, setSpecManagerOpen] = useState(false);
  const [filterManagerOpen, setFilterManagerOpen] = useState(false);
  const selectedId = useRequestStore((s) => s.selectedId);
  const requests = useRequestStore((s) => s.requests);
  const loadSpecs = useSpecStore((s) => s.loadFromStorage);
  const loadFilters = useFilterStore((s) => s.loadFromStorage);

  const selectedRequest = selectedId
    ? requests.find((r) => r.id === selectedId)
    : null;

  // Draggable splitter
  const containerRef = useRef<HTMLDivElement>(null);
  const [leftWidth, setLeftWidth] = useState<number | null>(null);
  const dragging = useRef(false);

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    dragging.current = true;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";

    const onMouseMove = (ev: MouseEvent) => {
      if (!dragging.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const x = ev.clientX - rect.left;
      const min = 200;
      const max = rect.width - 200;
      setLeftWidth(Math.max(min, Math.min(max, x)));
    };

    const onMouseUp = () => {
      dragging.current = false;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseup", onMouseUp);
    };

    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
  }, []);

  useNetworkCapture();

  useEffect(() => {
    loadSpecs();
    loadFilters();
  }, [loadSpecs, loadFilters]);

  return (
    <div className="h-screen flex flex-col bg-[var(--bg-primary)]">
      <Toolbar
        onImportSpec={() => setSpecManagerOpen(true)}
        onOpenFilter={() => setFilterManagerOpen(true)}
      />
      <div className="flex-1 flex min-h-0" ref={containerRef}>
        <div
          className="overflow-auto"
          style={{
            width: selectedRequest
              ? leftWidth ?? "50%"
              : "100%",
            flexShrink: 0,
          }}
        >
          <RequestList />
        </div>
        {selectedRequest && (
          <>
            <div
              onMouseDown={onMouseDown}
              className="w-[4px] shrink-0 cursor-col-resize bg-[var(--border-color)] hover:bg-[var(--accent-blue)] active:bg-[var(--accent-blue)] transition-colors"
            />
            <div className="flex-1 overflow-auto min-w-[200px]">
              <RequestDetail request={selectedRequest} />
            </div>
          </>
        )}
      </div>
      <SpecManager
        open={specManagerOpen}
        onClose={() => setSpecManagerOpen(false)}
      />
      <FilterManager
        open={filterManagerOpen}
        onClose={() => setFilterManagerOpen(false)}
      />
    </div>
  );
}
