import React, { useMemo, useState, useRef, useCallback } from "react";
import JsonView from "@uiw/react-json-view";
import type { CapturedRequest } from "../../shared/types";
import type { PontxAPI, Parameter } from "@pontx/spec";
import { useSpecStore } from "../stores/specStore";
import { matchRequest } from "../../shared/matching";
import { ParamsTable } from "./ParamsTable";

interface PlaygroundRequest {
  url: string;
  method: string;
  path?: Record<string, string>;
  query?: Record<string, string>;
  headers?: Record<string, string>;
  body?: any;
}

interface PlaygroundExecutionResult {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: any;
  duration: number;
}

type Tab = "request" | "response" | "headers" | "debug";

interface RequestDetailProps {
  request: CapturedRequest;
}

function tryParseJson(text: string | null): any {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function JsonDisplay({ data }: { data: any }) {
  if (data === null || data === undefined) {
    return (
      <div className="text-[var(--text-secondary)] text-xs py-2">
        No content
      </div>
    );
  }
  if (typeof data === "string") {
    const parsed = tryParseJson(data);
    if (parsed !== null) {
      return (
        <JsonView
          value={parsed}
          collapsed={false}
          displayDataTypes={false}
          displayObjectSize={false}
          style={{ fontSize: 12 }}
        />
      );
    }
    return (
      <pre className="text-xs p-2 bg-gray-50 rounded overflow-auto max-h-[300px] whitespace-pre-wrap break-all">
        {data}
      </pre>
    );
  }
  return (
    <JsonView
      value={data}
      collapsed={false}
      displayDataTypes={false}
      displayObjectSize={false}
      style={{ fontSize: 12 }}
    />
  );
}

function SearchableJsonDisplay({ data }: { data: any }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentMatch, setCurrentMatch] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  if (data === null || data === undefined) {
    return (
      <div className="text-[var(--text-secondary)] text-xs py-2">
        No content
      </div>
    );
  }

  const jsonText = typeof data === "string"
    ? (tryParseJson(data) !== null ? JSON.stringify(tryParseJson(data), null, 2) : data)
    : JSON.stringify(data, null, 2);

  const matches = searchTerm
    ? (() => {
        const indices: number[] = [];
        const lower = jsonText.toLowerCase();
        const term = searchTerm.toLowerCase();
        let pos = 0;
        while ((pos = lower.indexOf(term, pos)) !== -1) {
          indices.push(pos);
          pos += 1;
        }
        return indices;
      })()
    : [];

  const totalMatches = matches.length;

  const handlePrev = () => {
    setCurrentMatch((prev) => (prev - 1 + totalMatches) % totalMatches);
  };
  const handleNext = () => {
    setCurrentMatch((prev) => (prev + 1) % totalMatches);
  };

  // Build highlighted text
  const renderHighlightedText = () => {
    if (!searchTerm || matches.length === 0) {
      return jsonText;
    }

    const parts: React.ReactNode[] = [];
    let lastEnd = 0;
    const termLen = searchTerm.length;

    matches.forEach((startIdx, i) => {
      if (startIdx > lastEnd) {
        parts.push(jsonText.slice(lastEnd, startIdx));
      }
      const isCurrent = i === currentMatch;
      parts.push(
        <mark
          key={i}
          data-match-index={i}
          style={{
            backgroundColor: isCurrent ? "#f97316" : "#fde047",
            color: "inherit",
            borderRadius: 2,
          }}
          ref={isCurrent ? (el) => {
            if (el) el.scrollIntoView({ block: "center", behavior: "smooth" });
          } : undefined}
        >
          {jsonText.slice(startIdx, startIdx + termLen)}
        </mark>
      );
      lastEnd = startIdx + termLen;
    });

    if (lastEnd < jsonText.length) {
      parts.push(jsonText.slice(lastEnd));
    }

    return parts;
  };

  // When not searching, show normal JsonDisplay with interactive folding
  if (!searchOpen) {
    return (
      <div className="relative">
        <button
          onClick={() => setSearchOpen(true)}
          className="absolute right-1 top-1 p-1 rounded hover:bg-gray-200 transition-colors z-10"
          title="Search"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
        </button>
        <JsonDisplay data={data} />
      </div>
    );
  }

  return (
    <div className="relative" ref={containerRef}>
      {/* Search bar */}
      <div className="sticky top-0 z-10 flex items-center gap-1 px-2 py-1 bg-gray-100 border border-[var(--border-color)] rounded mb-1">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-gray-400">
          <circle cx="11" cy="11" r="8" />
          <path d="M21 21l-4.35-4.35" />
        </svg>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => { setSearchTerm(e.target.value); setCurrentMatch(0); }}
          placeholder="Search..."
          className="flex-1 text-xs px-1 py-0.5 bg-transparent outline-none"
          autoFocus
        />
        {searchTerm && totalMatches > 0 && (
          <span className="text-[10px] text-[var(--text-secondary)] shrink-0">
            {currentMatch + 1}/{totalMatches}
          </span>
        )}
        {searchTerm && totalMatches === 0 && (
          <span className="text-[10px] text-red-500 shrink-0">No results</span>
        )}
        <button
          onClick={handlePrev}
          disabled={totalMatches === 0}
          className="p-0.5 rounded hover:bg-gray-200 disabled:opacity-30"
          title="Previous"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6" /></svg>
        </button>
        <button
          onClick={handleNext}
          disabled={totalMatches === 0}
          className="p-0.5 rounded hover:bg-gray-200 disabled:opacity-30"
          title="Next"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6" /></svg>
        </button>
        <button
          onClick={() => { setSearchOpen(false); setSearchTerm(""); setCurrentMatch(0); }}
          className="p-0.5 rounded hover:bg-gray-200"
          title="Close"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
        </button>
      </div>

      {/* JSON content with highlights */}
      <pre className="text-xs p-2 bg-gray-50 rounded overflow-auto max-h-[400px] whitespace-pre-wrap break-all">
        {renderHighlightedText()}
      </pre>
    </div>
  );
}

function CopyButton({ text, label }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  }, [text]);

  return (
    <button
      onClick={handleCopy}
      className="shrink-0 p-0.5 rounded hover:bg-gray-200 transition-colors flex items-center gap-1"
      title="Copy"
    >
      {copied ? (
        <span className="text-[10px] text-green-600 px-1">Copied!</span>
      ) : (
        <>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
            <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
          </svg>
          {label && <span className="text-[10px]">{label}</span>}
        </>
      )}
    </button>
  );
}

export function RequestDetail({ request }: RequestDetailProps) {
  const [activeTab, setActiveTab] = useState<Tab>("request");
  const matchIndex = useSpecStore((s) => s.matchIndex);
  const specs = useSpecStore((s) => s.specs);

  const matched = useMemo(() => {
    return matchRequest(matchIndex, request.method, request.url);
  }, [matchIndex, request.method, request.url]);

  const api: PontxAPI | undefined = matched?.api;

  const matchedSpec = useMemo(() => {
    if (!matched) return null;
    return specs.find((s) => s.name === matched.specName) ?? null;
  }, [specs, matched]);

  // Build api with default values from current request for Debug tab
  const apiWithDefaults = useMemo(() => {
    if (!api || !matchedSpec) return null;
    const apiWithComponents = { ...api, components: matchedSpec.components };

    // Extract current request's actual values
    let queryParams: Record<string, string> = {};
    try {
      const url = new URL(request.url);
      queryParams = Object.fromEntries(url.searchParams.entries());
    } catch {}
    const pathParams =
      matched?.pathParams || request.matchedApi?.pathParams || {};
    const bodyJson = tryParseJson(request.requestBody);

    // Clone api and inject defaults into parameters
    const clonedApi = { ...apiWithComponents };
    if (clonedApi.parameters) {
      clonedApi.parameters = clonedApi.parameters.map((p: Parameter) => {
        let defaultValue: any;
        if (p.in === "query" && queryParams[p.name] !== undefined) {
          defaultValue = queryParams[p.name];
        } else if (p.in === "path" && pathParams[p.name] !== undefined) {
          defaultValue = pathParams[p.name];
        } else if (p.in === "body" && bodyJson !== null) {
          defaultValue = bodyJson;
        }

        if (defaultValue !== undefined) {
          return {
            ...p,
            schema: { ...p.schema, default: defaultValue },
          };
        }
        return p;
      });
    }
    return clonedApi;
  }, [api, matchedSpec, request, matched]);

  // Normalize servers: derive from current request URL origin
  const normalizedServers = useMemo(() => {
    try {
      const origin = new URL(request.url).origin;
      return [{ url: origin }];
    } catch {
      return matchedSpec?.servers;
    }
  }, [request.url, matchedSpec]);

  const hasSpec = !!matched;
  const tabs: { key: Tab; label: string; specOnly?: boolean }[] = [
    { key: "request", label: "Request" },
    { key: "response", label: "Response" },
    { key: "headers", label: "Headers" },
    { key: "debug", label: "Debug", specOnly: true },
  ];

  const visibleTabs = tabs.filter((t) => !t.specOnly || hasSpec);

  // Parse URL query params
  const queryParams = useMemo(() => {
    try {
      const url = new URL(request.url);
      return Object.fromEntries(url.searchParams.entries());
    } catch {
      return {};
    }
  }, [request.url]);

  // Spec parameters by location
  const specParams = useMemo(() => {
    const grouped = {
      query: [] as Parameter[],
      path: [] as Parameter[],
      body: [] as Parameter[],
      header: [] as Parameter[],
    };
    if (!api?.parameters) return grouped;
    for (const p of api.parameters) {
      if (p.in in grouped) grouped[p.in as keyof typeof grouped].push(p);
    }
    return grouped;
  }, [api]);

  return (
    <div className="bg-[var(--bg-secondary)] h-full flex flex-col">
      {/* API info header */}
      {matched && (
        <div className="px-3 py-1.5 bg-blue-50 text-xs border-b border-[var(--border-color)]">
          <span className="font-medium text-[var(--accent-blue)]">
            {matched.specName}.{matched.tagName}.{matched.apiName}
          </span>
          {api?.summary && (
            <span className="ml-2 text-[var(--text-secondary)]">
              — {api.summary}
            </span>
          )}
        </div>
      )}

      {/* URL */}
      <div
        className="px-3 py-1 text-[10px] text-[var(--text-secondary)] border-b border-[var(--border-color)] flex items-center gap-1"
        title={request.url}
      >
        <span className="truncate flex-1">{request.method} {request.url}</span>
        <CopyButton text={request.url} />
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[var(--border-color)]">
        {visibleTabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-3 py-1.5 text-xs ${
              activeTab === tab.key
                ? "border-b-2 border-[var(--accent-blue)] text-[var(--accent-blue)] font-medium"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-auto">
        {activeTab === "request" && (
          <div className="p-2">
            <RequestTab
              url={request.url}
              method={request.method}
              queryParams={queryParams}
              pathParams={
                matched?.pathParams || request.matchedApi?.pathParams
              }
              requestBody={request.requestBody}
              specParams={specParams}
            />
          </div>
        )}
        {activeTab === "response" && (
          <div className="p-2">
            <ResponseTab responseBody={request.responseBody} api={api} />
          </div>
        )}
        {activeTab === "headers" && (
          <div className="p-2">
            <HeadersTab
              requestHeaders={request.requestHeaders}
              responseHeaders={request.responseHeaders}
            />
          </div>
        )}
        {activeTab === "debug" && apiWithDefaults && matchedSpec && (
          <DebugTab
            key={request.id}
            api={apiWithDefaults}
            specName={matchedSpec.name}
            servers={normalizedServers}
            currentRequest={request}
            currentPathParams={matched?.pathParams || request.matchedApi?.pathParams}
          />
        )}
      </div>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-[10px] text-[var(--text-secondary)] mb-1 mt-3 first:mt-0 uppercase tracking-wide font-medium">
      {children}
    </div>
  );
}

function RequestTab({
  url,
  method,
  queryParams,
  pathParams,
  requestBody,
  specParams,
}: {
  url: string;
  method: string;
  queryParams: Record<string, string>;
  pathParams?: Record<string, string>;
  requestBody: string | null;
  specParams: {
    query: Parameter[];
    path: Parameter[];
    body: Parameter[];
    header: Parameter[];
  };
}) {
  const hasPath =
    specParams.path.length > 0 ||
    (pathParams && Object.keys(pathParams).length > 0);
  const hasQuery =
    specParams.query.length > 0 || Object.keys(queryParams).length > 0;
  const hasBody = specParams.body.length > 0 || requestBody;

  const pathTableParams = specParams.path.length
    ? specParams.path.map((p) => ({
        name: p.name,
        value: pathParams?.[p.name],
        required: p.required,
        description: p.schema?.description,
        schema: p.schema,
      }))
    : pathParams
      ? Object.entries(pathParams).map(([name, value]) => ({ name, value }))
      : [];

  const queryTableParams = specParams.query.length
    ? specParams.query.map((p) => ({
        name: p.name,
        value: queryParams[p.name],
        required: p.required,
        description: p.schema?.description,
        schema: p.schema,
      }))
    : Object.entries(queryParams).map(([name, value]) => ({ name, value }));

  const parsed = tryParseJson(requestBody);
  const bodySchema = specParams.body.find((p) => p.in === "body")?.schema;

  if (!hasPath && !hasQuery && !hasBody) {
    return (
      <div className="text-[var(--text-secondary)] text-xs py-4 text-center">
        No request parameters
      </div>
    );
  }

  const buildCopyText = () => {
    const lines: string[] = [];
    lines.push(`URL: ${method.toUpperCase()} ${url}`);

    const pathWithValues = pathTableParams.filter((p) => p.value !== undefined && p.value !== null);
    if (pathWithValues.length > 0) {
      lines.push("");
      lines.push("Path Parameters:");
      for (const p of pathWithValues) {
        lines.push(`  ${p.name}: ${p.value}`);
      }
    }

    const queryWithValues = queryTableParams.filter((p) => p.value !== undefined && p.value !== null);
    if (queryWithValues.length > 0) {
      lines.push("");
      lines.push("Query Parameters:");
      for (const p of queryWithValues) {
        lines.push(`  ${p.name}: ${p.value}`);
      }
    }

    if (hasBody && (parsed ?? requestBody)) {
      lines.push("");
      lines.push("Body:");
      const bodyData = parsed ?? requestBody;
      lines.push(typeof bodyData === "string" ? bodyData : JSON.stringify(bodyData, null, 2));
    }

    return lines.join("\n");
  };

  return (
    <div>
      <div className="flex justify-end mb-2">
        <CopyButton text={buildCopyText()} label="Copy Request" />
      </div>
      {hasPath && (
        <>
          <SectionTitle>Path Parameters</SectionTitle>
          <ParamsTable params={pathTableParams} />
        </>
      )}
      {hasQuery && (
        <>
          <SectionTitle>Query Parameters</SectionTitle>
          <ParamsTable params={queryTableParams} />
        </>
      )}
      {hasBody && (
        <>
          <SectionTitle>Request Body</SectionTitle>
          {bodySchema && (
            <div className="mb-2">
              <div className="text-[10px] text-[var(--text-secondary)] mb-1">
                Spec Schema
              </div>
              <JsonDisplay data={bodySchema} />
            </div>
          )}
          <JsonDisplay data={parsed ?? requestBody} />
        </>
      )}
    </div>
  );
}

function ResponseTab({
  responseBody,
}: {
  responseBody: string | null;
  api?: PontxAPI;
}) {
  const parsed = tryParseJson(responseBody);

  return <SearchableJsonDisplay data={parsed ?? responseBody} />;
}

function HeadersTab({
  requestHeaders,
  responseHeaders,
}: {
  requestHeaders: Record<string, string>;
  responseHeaders: Record<string, string>;
}) {
  return (
    <div>
      <SectionTitle>Request Headers</SectionTitle>
      <div className="space-y-0.5 mb-3">
        {Object.entries(requestHeaders).map(([k, v]) => (
          <div key={k} className="text-xs">
            <span className="font-medium">{k}:</span>{" "}
            <span className="text-[var(--text-secondary)]">{v}</span>
          </div>
        ))}
      </div>
      <SectionTitle>Response Headers</SectionTitle>
      <div className="space-y-0.5">
        {Object.entries(responseHeaders).map(([k, v]) => (
          <div key={k} className="text-xs">
            <span className="font-medium">{k}:</span>{" "}
            <span className="text-[var(--text-secondary)]">{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// --- Debug Tab ---
function DebugTab({
  api,
  servers,
  currentRequest,
  currentPathParams,
}: {
  api: any;
  specName: string;
  servers?: any[];
  currentRequest: CapturedRequest;
  currentPathParams?: Record<string, string>;
}) {
  const [executionResult, setExecutionResult] =
    useState<PlaygroundExecutionResult | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [serverUrl, setServerUrl] = useState(
    () => servers?.[0]?.url || ""
  );

  // Extract parameters by type
  const paramsByType = useMemo(() => {
    const result = {
      path: [] as Parameter[],
      query: [] as Parameter[],
      body: null as Parameter | null,
    };
    if (!api?.parameters) return result;
    for (const p of api.parameters) {
      if (p.in === "path") result.path.push(p);
      else if (p.in === "query") result.query.push(p);
      else if (p.in === "body") result.body = p;
    }
    return result;
  }, [api]);

  // Initialize path values from spec defaults (which contain current request values)
  const [pathValues, setPathValues] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    // First fill from spec parameters (with defaults from current request)
    for (const p of paramsByType.path) {
      init[p.name] = String(p.schema?.default ?? "");
    }
    // Also fill any path params not in spec
    if (currentPathParams) {
      for (const [k, v] of Object.entries(currentPathParams)) {
        if (!(k in init)) init[k] = v;
      }
    }
    return init;
  });

  // Initialize query values from spec defaults + current request URL params
  const [queryValues, setQueryValues] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    // From spec parameters (with defaults)
    for (const p of paramsByType.query) {
      init[p.name] = String(p.schema?.default ?? "");
    }
    // Also fill query params from current request URL that aren't in spec
    try {
      const url = new URL(currentRequest.url);
      for (const [k, v] of url.searchParams.entries()) {
        if (!(k in init)) init[k] = v;
      }
    } catch {}
    return init;
  });

  // Initialize body from spec default (which contains current request body)
  const [bodyText, setBodyText] = useState(() => {
    const bodyParam = paramsByType.body;
    if (bodyParam?.schema?.default) {
      return typeof bodyParam.schema.default === "string"
        ? bodyParam.schema.default
        : JSON.stringify(bodyParam.schema.default, null, 2);
    }
    // Fallback: use current request body directly
    if (currentRequest.requestBody) {
      const parsed = tryParseJson(currentRequest.requestBody);
      return parsed
        ? JSON.stringify(parsed, null, 2)
        : currentRequest.requestBody;
    }
    return "";
  });

  const handleExecute = async () => {
    setIsExecuting(true);
    setExecutionResult(null);

    const request: PlaygroundRequest = {
      url: serverUrl,
      method: api.method || "GET",
      path: pathValues,
      query: Object.fromEntries(
        Object.entries(queryValues).filter(([, v]) => v !== "")
      ),
      headers: { "Content-Type": "application/json" },
      body: bodyText || undefined,
    };

    const startTime = Date.now();

    // Build full URL
    let baseUrl = request.url.replace(/\/$/, "");
    let apiPath = api.path || "";
    if (request.path) {
      for (const [key, value] of Object.entries(request.path)) {
        apiPath = apiPath.replace(`{${key}}`, encodeURIComponent(value));
      }
    }
    let fullUrl = baseUrl + (apiPath.startsWith("/") ? apiPath : "/" + apiPath);
    if (request.query && Object.keys(request.query).length > 0) {
      const qs = new URLSearchParams(request.query).toString();
      fullUrl += "?" + qs;
    }

    const hasBody =
      request.body &&
      !["GET", "HEAD"].includes(request.method.toUpperCase());
    const bodyStr = hasBody
      ? typeof request.body === "string"
        ? request.body
        : JSON.stringify(request.body)
      : null;

    const resultKey = '__pontxDebug_' + Date.now();
    const fetchCode = `
      window["${resultKey}"] = null;
      fetch(${JSON.stringify(fullUrl)}, {
        method: ${JSON.stringify(request.method)},
        headers: ${JSON.stringify(request.headers || {})},
        ${bodyStr ? `body: ${JSON.stringify(bodyStr)},` : ""}
        credentials: 'include'
      }).then(function(res) {
        var headers = {};
        res.headers.forEach(function(v, k) { headers[k] = v; });
        var ct = res.headers.get('content-type') || '';
        var status = res.status;
        var statusText = res.statusText;
        var bodyPromise = ct.includes('application/json') ? res.json() : res.text();
        return bodyPromise.then(function(body) {
          window["${resultKey}"] = JSON.stringify({
            status: status,
            statusText: statusText,
            headers: headers,
            body: body
          });
        });
      }).catch(function(e) {
        window["${resultKey}"] = JSON.stringify({
          status: 0,
          statusText: e.message || 'Network Error',
          headers: {},
          body: { error: e.message }
        });
      });
      "pending"
    `;

    try {
      if (typeof chrome !== "undefined" && chrome.devtools?.inspectedWindow) {
        // Fire the fetch in the inspected page
        chrome.devtools.inspectedWindow.eval(fetchCode);

        // Poll for the result
        const pollInterval = setInterval(() => {
          chrome.devtools.inspectedWindow.eval(
            `window["${resultKey}"]`,
            (result: any) => {
              if (result === null || result === undefined) return; // still pending
              clearInterval(pollInterval);
              const duration = Date.now() - startTime;
              // Clean up
              chrome.devtools.inspectedWindow.eval(`delete window["${resultKey}"]`);
              try {
                const parsed = JSON.parse(result as string);
                setExecutionResult({ ...parsed, duration });
              } catch {
                setExecutionResult({
                  status: 0,
                  statusText: "Parse Error",
                  headers: {},
                  body: { error: "Failed to parse response", raw: result },
                  duration,
                });
              }
              setIsExecuting(false);
            }
          );
        }, 100);
      } else {
        const response = await fetch(fullUrl, {
          method: request.method,
          headers: request.headers,
          ...(bodyStr ? { body: bodyStr } : {}),
        });
        const duration = Date.now() - startTime;
        const responseHeaders: Record<string, string> = {};
        response.headers.forEach((v, k) => {
          responseHeaders[k] = v;
        });
        const ct = response.headers.get("content-type") || "";
        const body = ct.includes("application/json")
          ? await response.json()
          : await response.text();
        setExecutionResult({
          status: response.status,
          statusText: response.statusText,
          headers: responseHeaders,
          body,
          duration,
        });
        setIsExecuting(false);
      }
    } catch (err: any) {
      setExecutionResult({
        status: 0,
        statusText: err.message || "Network Error",
        headers: {},
        body: { error: err.message },
        duration: Date.now() - startTime,
      });
      setIsExecuting(false);
    }
  };

  return (
    <div className="p-3 space-y-3">
      {/* Server URL */}
      <div>
        <SectionTitle>Server URL</SectionTitle>
        <input
          type="text"
          value={serverUrl}
          onChange={(e) => setServerUrl(e.target.value)}
          className="w-full text-xs px-2 py-1 border border-[var(--border-color)] rounded bg-white"
        />
      </div>

      {/* Path Parameters */}
      {paramsByType.path.length > 0 && (
        <div>
          <SectionTitle>Path Parameters</SectionTitle>
          <div className="space-y-1">
            {paramsByType.path.map((p) => (
              <div key={p.name} className="flex items-center gap-2">
                <label className="text-xs w-24 shrink-0 font-medium">
                  {p.name}
                  {p.required && (
                    <span className="text-[var(--accent-red)]">*</span>
                  )}
                </label>
                <input
                  type="text"
                  value={pathValues[p.name] || ""}
                  onChange={(e) =>
                    setPathValues((prev) => ({
                      ...prev,
                      [p.name]: e.target.value,
                    }))
                  }
                  placeholder={p.schema?.description || p.name}
                  className="flex-1 text-xs px-2 py-1 border border-[var(--border-color)] rounded bg-white"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Query Parameters */}
      {paramsByType.query.length > 0 && (
        <div>
          <SectionTitle>Query Parameters</SectionTitle>
          <div className="space-y-1">
            {paramsByType.query.map((p) => (
              <div key={p.name} className="flex items-center gap-2">
                <label className="text-xs w-24 shrink-0 font-medium">
                  {p.name}
                  {p.required && (
                    <span className="text-[var(--accent-red)]">*</span>
                  )}
                </label>
                <input
                  type="text"
                  value={queryValues[p.name] || ""}
                  onChange={(e) =>
                    setQueryValues((prev) => ({
                      ...prev,
                      [p.name]: e.target.value,
                    }))
                  }
                  placeholder={p.schema?.description || p.name}
                  className="flex-1 text-xs px-2 py-1 border border-[var(--border-color)] rounded bg-white"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Body */}
      {paramsByType.body && (
        <div>
          <SectionTitle>Request Body</SectionTitle>
          <textarea
            value={bodyText}
            onChange={(e) => setBodyText(e.target.value)}
            rows={6}
            className="w-full text-xs px-2 py-1 border border-[var(--border-color)] rounded bg-white font-mono"
            placeholder="JSON body..."
          />
        </div>
      )}

      {/* Execute button */}
      <button
        onClick={handleExecute}
        disabled={isExecuting}
        className={`px-4 py-1.5 text-xs font-medium rounded text-white ${
          isExecuting
            ? "bg-gray-400 cursor-not-allowed"
            : "bg-[var(--accent-blue)] hover:opacity-90 cursor-pointer"
        }`}
      >
        {isExecuting ? "Executing..." : "Execute"}
      </button>

      {/* Result */}
      {executionResult && (
        <DebugResult result={executionResult} />
      )}
    </div>
  );
}

function DebugResult({ result }: { result: PlaygroundExecutionResult }) {
  const [resultTab, setResultTab] = useState<"body" | "headers">("body");
  const hasHeaders = Object.keys(result.headers).length > 0;

  return (
    <div className="border-t border-[var(--border-color)] pt-3">
      <div className="flex items-center gap-3 text-xs mb-2">
        <span
          className={`font-medium ${
            result.status >= 200 && result.status < 300
              ? "text-[var(--accent-green)]"
              : "text-[var(--accent-red)]"
          }`}
        >
          {result.status} {result.statusText}
        </span>
        <span className="text-[var(--text-secondary)]">
          {result.duration}ms
        </span>
      </div>

      {hasHeaders && (
        <div className="flex border-b border-[var(--border-color)] mb-2">
          {(["body", "headers"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setResultTab(tab)}
              className={`px-3 py-1 text-xs ${
                resultTab === tab
                  ? "border-b-2 border-[var(--accent-blue)] text-[var(--accent-blue)] font-medium"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {tab === "body" ? "Body" : "Headers"}
            </button>
          ))}
        </div>
      )}

      {resultTab === "body" && <SearchableJsonDisplay data={result.body} />}
      {resultTab === "headers" && (
        <div className="space-y-0.5">
          {Object.entries(result.headers).map(([k, v]) => (
            <div key={k} className="text-xs">
              <span className="font-medium">{k}:</span>{" "}
              <span className="text-[var(--text-secondary)]">{v}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
