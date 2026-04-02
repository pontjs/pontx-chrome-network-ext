export interface MatchedApiInfo {
  specName: string;
  tagName: string;
  apiName: string;
  pathParams?: Record<string, string>;
}

export interface CapturedRequest {
  id: string;
  method: string;
  url: string;
  statusCode: number;
  requestHeaders: Record<string, string>;
  responseHeaders: Record<string, string>;
  requestBody: string | null;
  responseBody: string | null;
  timestamp: number;
  duration: number;
  matchedApi?: MatchedApiInfo;
}
