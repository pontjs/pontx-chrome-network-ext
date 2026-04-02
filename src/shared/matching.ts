import type { PontxSpec, PontxAPI } from "@pontx/spec";
import type { MatchedApiInfo } from "./types";

interface CompiledRoute {
  specName: string;
  tagName: string;
  apiName: string;
  method: string;
  regex: RegExp;
  paramNames: string[];
  api: PontxAPI;
  fullPath: string; // for debugging
}

export interface MatchIndex {
  routes: CompiledRoute[];
}

function extractBasePath(spec: PontxSpec): string {
  const serverUrl = spec.servers?.[0]?.url;
  if (!serverUrl) return "";

  // Try parsing as full URL (e.g. "https://api.example.com/api/v1")
  // Add protocol if missing to help URL parsing
  let urlStr = serverUrl;
  if (!urlStr.includes("://")) {
    urlStr = "https://" + urlStr;
  }

  try {
    const url = new URL(urlStr);
    // Extract only the pathname part, ignore the hostname
    const p = url.pathname.replace(/\/$/, "");
    // "/" or "" means no basePath
    return p === "/" ? "" : p;
  } catch {
    return "";
  }
}

function buildFullPath(basePath: string, apiPath: string): string {
  // Ensure apiPath starts with /
  const normalizedApiPath = apiPath.startsWith("/") ? apiPath : "/" + apiPath;

  // If basePath is empty or "/", just use apiPath
  if (!basePath || basePath === "/") return normalizedApiPath;

  // If apiPath already starts with basePath, don't duplicate
  if (normalizedApiPath.startsWith(basePath + "/") || normalizedApiPath === basePath) {
    return normalizedApiPath;
  }

  return basePath + normalizedApiPath;
}

function pathToRegex(fullPath: string): {
  regex: RegExp;
  paramNames: string[];
} {
  const paramNames: string[] = [];
  const regexStr = fullPath
    .split("/")
    .map((seg) => {
      const match = seg.match(/^\{(.+)\}$/);
      if (match) {
        paramNames.push(match[1]);
        return "([^/]+)";
      }
      return seg.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    })
    .join("/");

  return {
    regex: new RegExp("^" + regexStr + "(?:\\?.*)?$"),
    paramNames,
  };
}

export function buildMatchIndex(specs: PontxSpec[]): MatchIndex {
  const routes: CompiledRoute[] = [];

  for (const spec of specs) {
    const basePath = extractBasePath(spec);

    for (const [key, api] of Object.entries(spec.apis)) {
      if (!api.path) continue;

      const slashIndex = key.indexOf("/");
      const tagName = slashIndex >= 0 ? key.slice(0, slashIndex) : "";
      const apiName = slashIndex >= 0 ? key.slice(slashIndex + 1) : key;

      const fullPath = buildFullPath(basePath, api.path);
      const { regex, paramNames } = pathToRegex(fullPath);
      const method = (api.method || "POST").toUpperCase();

      routes.push({
        specName: spec.name,
        tagName,
        apiName,
        method,
        regex,
        paramNames,
        api,
        fullPath,
      });
    }

    console.log(
      `[Pontx] Spec "${spec.name}": ${Object.keys(spec.apis).length} APIs, basePath="${basePath}", sample routes:`,
      routes
        .filter((r) => r.specName === spec.name)
        .slice(0, 5)
        .map((r) => `${r.method} ${r.fullPath} → ${r.regex}`)
    );
  }

  return { routes };
}

export function matchRequest(
  index: MatchIndex,
  method: string,
  url: string
): (MatchedApiInfo & { api: PontxAPI }) | null {
  let pathname: string;
  try {
    pathname = new URL(url).pathname;
  } catch {
    pathname = url.split("?")[0];
  }

  // Remove trailing slash for consistent matching
  if (pathname.length > 1 && pathname.endsWith("/")) {
    pathname = pathname.slice(0, -1);
  }

  const upperMethod = method.toUpperCase();

  for (const route of index.routes) {
    if (route.method !== upperMethod) continue;

    const match = pathname.match(route.regex);
    if (match) {
      const pathParams: Record<string, string> = {};
      route.paramNames.forEach((name, i) => {
        pathParams[name] = decodeURIComponent(match[i + 1]);
      });
      return {
        specName: route.specName,
        tagName: route.tagName,
        apiName: route.apiName,
        pathParams,
        api: route.api,
      };
    }
  }

  return null;
}
