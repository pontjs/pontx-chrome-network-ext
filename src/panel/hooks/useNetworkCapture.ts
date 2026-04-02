import { useEffect, useRef } from "react";
import { useRequestStore } from "../stores/requestStore";
import { useSpecStore } from "../stores/specStore";
import { useFilterStore, shouldCaptureUrl } from "../stores/filterStore";
import { matchRequest } from "../../shared/matching";
import type { CapturedRequest } from "../../shared/types";

let idCounter = 0;

export function useNetworkCapture() {
  const addRequest = useRequestStore((s) => s.addRequest);
  const rematchAll = useRequestStore((s) => s.rematchAll);
  const recording = useRequestStore((s) => s.recording);
  const matchIndex = useSpecStore((s) => s.matchIndex);
  const rules = useFilterStore((s) => s.rules);
  const matchIndexRef = useRef(matchIndex);
  const prevMatchIndexRef = useRef(matchIndex);
  const rulesRef = useRef(rules);

  matchIndexRef.current = matchIndex;
  rulesRef.current = rules;

  // Re-match all existing requests when spec index changes
  useEffect(() => {
    if (matchIndex === prevMatchIndexRef.current) return;
    prevMatchIndexRef.current = matchIndex;

    if (matchIndex.routes.length === 0) return;

    rematchAll((method, url) => {
      const matched = matchRequest(matchIndex, method, url);
      if (!matched) return undefined;
      return {
        specName: matched.specName,
        tagName: matched.tagName,
        apiName: matched.apiName,
        pathParams: matched.pathParams,
      };
    });
  }, [matchIndex, rematchAll]);

  useEffect(() => {
    if (!recording) return;
    if (typeof chrome === "undefined" || !chrome.devtools?.network) return;

    const handler = (entry: chrome.devtools.network.Request) => {
      const resourceType = (entry as any)._resourceType;
      if (resourceType !== "xhr" && resourceType !== "fetch") return;

      const url = entry.request.url;

      // Apply whitelist/blacklist filtering
      if (!shouldCaptureUrl(url, rulesRef.current)) return;

      const id = `req-${++idCounter}-${Date.now()}`;
      const method = entry.request.method;
      const statusCode = entry.response.status;

      const requestHeaders: Record<string, string> = {};
      entry.request.headers.forEach((h: any) => {
        requestHeaders[h.name] = h.value;
      });

      const responseHeaders: Record<string, string> = {};
      entry.response.headers.forEach((h: any) => {
        responseHeaders[h.name] = h.value;
      });

      const requestBody = entry.request.postData?.text ?? null;
      const duration = entry.time ?? 0;
      const timestamp = new Date(entry.startedDateTime).getTime();

      // Match against specs
      const matched = matchRequest(matchIndexRef.current, method, url);

      const captured: CapturedRequest = {
        id,
        method,
        url,
        statusCode,
        requestHeaders,
        responseHeaders,
        requestBody,
        responseBody: null,
        timestamp,
        duration,
        matchedApi: matched
          ? {
              specName: matched.specName,
              tagName: matched.tagName,
              apiName: matched.apiName,
              pathParams: matched.pathParams,
            }
          : undefined,
      };

      // Get response body async
      entry.getContent((content: string) => {
        captured.responseBody = content;
        addRequest({ ...captured });
      });
    };

    chrome.devtools.network.onRequestFinished.addListener(
      handler as (entry: chrome.devtools.network.Request) => void
    );

    return () => {
      chrome.devtools.network.onRequestFinished.removeListener(
        handler as (entry: chrome.devtools.network.Request) => void
      );
    };
  }, [recording, addRequest]);
}
