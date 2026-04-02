import React from "react";
import { useRequestStore } from "../stores/requestStore";
import type { CapturedRequest } from "../../shared/types";

function getMethodColor(method: string): string {
  switch (method.toUpperCase()) {
    case "GET":
      return "text-green-600";
    case "POST":
      return "text-blue-600";
    case "PUT":
      return "text-orange-600";
    case "DELETE":
      return "text-red-600";
    case "PATCH":
      return "text-purple-600";
    default:
      return "text-gray-600";
  }
}

function getStatusColor(status: number): string {
  if (status >= 200 && status < 300) return "text-green-600";
  if (status >= 300 && status < 400) return "text-orange-500";
  if (status >= 400) return "text-red-600";
  return "text-gray-500";
}

function getDisplayName(request: CapturedRequest): {
  label: string;
  isApi: boolean;
} {
  if (request.matchedApi) {
    const { specName, tagName, apiName } = request.matchedApi;
    return {
      label: `${specName}.${tagName}.${apiName}`,
      isApi: true,
    };
  }
  try {
    return { label: new URL(request.url).pathname, isApi: false };
  } catch {
    return { label: request.url, isApi: false };
  }
}

export function RequestList() {
  const requests = useRequestStore((s) => s.requests);
  const selectedId = useRequestStore((s) => s.selectedId);
  const selectRequest = useRequestStore((s) => s.selectRequest);
  const filterText = useRequestStore((s) => s.filterText);

  const filtered = filterText
    ? requests.filter((r) => {
        const text = filterText.toLowerCase();
        const { label } = getDisplayName(r);
        return (
          r.url.toLowerCase().includes(text) ||
          r.method.toLowerCase().includes(text) ||
          label.toLowerCase().includes(text)
        );
      })
    : requests;

  return (
    <div className="flex-1 overflow-auto">
      <table className="w-full text-xs">
        <thead className="sticky top-0 bg-[var(--bg-secondary)] border-b border-[var(--border-color)]">
          <tr className="text-left text-[var(--text-secondary)]">
            <th className="px-2 py-1 w-16 font-medium">Method</th>
            <th className="px-2 py-1 font-medium">Name</th>
            <th className="px-2 py-1 w-14 font-medium">Status</th>
            <th className="px-2 py-1 w-16 font-medium">Time</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((req) => (
            <RequestRow
              key={req.id}
              request={req}
              selected={req.id === selectedId}
              onClick={() => selectRequest(req.id)}
            />
          ))}
        </tbody>
      </table>
      {filtered.length === 0 && (
        <div className="text-center text-[var(--text-secondary)] py-8 text-xs">
          {requests.length === 0
            ? "Recording network activity..."
            : "No matching requests"}
        </div>
      )}
    </div>
  );
}

function RequestRow({
  request,
  selected,
  onClick,
}: {
  request: CapturedRequest;
  selected: boolean;
  onClick: () => void;
}) {
  const { label, isApi } = getDisplayName(request);

  return (
    <tr
      onClick={onClick}
      className={`cursor-pointer border-b border-[var(--border-color)] ${
        selected ? "bg-[var(--row-selected)]" : "hover:bg-[var(--row-hover)]"
      }`}
    >
      <td
        className={`px-2 py-1 font-medium ${getMethodColor(request.method)}`}
      >
        {request.method}
      </td>
      <td className="px-2 py-1 truncate max-w-[400px]" title={request.url}>
        {isApi ? (
          <span className="text-[var(--accent-blue)] font-medium">
            {label}
          </span>
        ) : (
          label
        )}
      </td>
      <td className={`px-2 py-1 ${getStatusColor(request.statusCode)}`}>
        {request.statusCode}
      </td>
      <td className="px-2 py-1 text-[var(--text-secondary)]">
        {request.duration ? `${Math.round(request.duration)}ms` : "-"}
      </td>
    </tr>
  );
}
