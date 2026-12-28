
// Configure with VITE_API_BASE_URL at build time (see .env.example).
// The fallback keeps `npm run dev` working against the local Tomcat.
const DEFAULT_API_BASE_URL =
  "http://localhost:8085/crop-disease-backend/api";

function resolveApiBase(): { baseUrl: string; basePath: string } {
  const configured = (import.meta.env.VITE_API_BASE_URL ?? "").trim();
  const baseUrl = (configured || DEFAULT_API_BASE_URL).replace(/\/+$/, "");

  let basePath = "";

  try {
    basePath = new URL(baseUrl, window.location.origin).pathname.replace(/\/+$/, "");
  } catch {
    basePath = "";
  }

  return { baseUrl, basePath };
}

const API_BASE = resolveApiBase();

const API_BASE_URL = API_BASE.baseUrl;

const API_BASE_PATH = API_BASE.basePath;

const REQUEST_TIMEOUT_MS = 15_000;
const MAX_READ_RETRIES = 2;
const RETRYABLE_STATUS_CODES = new Set([408, 429, 500, 502, 503, 504]);

/**
 * Creates a correct backend URL.
 * Prevents duplicated backend paths.
 */
export function apiUrl(path: string): string {
  if (!path) return "";

  // Keep absolute URLs unchanged.
  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  let normalizedPath = path.trim();

  // Remove repeated backend prefixes. An empty prefix would match every
  // path and loop forever, so it is skipped.
  if (API_BASE_PATH) {
    while (
      normalizedPath === API_BASE_PATH ||
      normalizedPath.startsWith(`${API_BASE_PATH}/`)
    ) {
      normalizedPath = normalizedPath.substring(API_BASE_PATH.length);
    }
  }

  // The backend stores media URLs with its servlet context path, for example
  // /crop-disease-backend/api/reports/5/photo. Keep only the endpoint part
  // after /api/, so the URL stays correct behind a proxy or another host.
  const apiMarker = normalizedPath.lastIndexOf("/api/");

  if (apiMarker > 0) {
    normalizedPath = normalizedPath.substring(apiMarker + 4);
  }

  if (!normalizedPath.startsWith("/")) {
    normalizedPath = `/${normalizedPath}`;
  }

  if (normalizedPath === "/") {
    return API_BASE_URL;
  }

  return `${API_BASE_URL}${normalizedPath}`;
}

function friendlyHttpError(status: number): string {
  if (status === 401) return "Please log in to continue.";
  if (status === 403) return "You are not allowed to do this.";
  if (status === 404) return "The server does not have this endpoint. Check that the backend is up to date.";
  if (status >= 500) return "The server had a problem. Please try again.";
  return `Request failed: ${status}`;
}

function looksLikeHtml(text: string): boolean {
  return /<\s*(!doctype|html|head|body|h1|p)\b/i.test(text.trim().slice(0, 200));
}

function isRetryableRequest(method: string): boolean {
  return method === "GET" || method === "HEAD";
}

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function requestOnce(
  url: string,
  options: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
  const callerSignal = options.signal;

  const abortFromCaller = () => controller.abort();
  callerSignal?.addEventListener("abort", abortFromCaller, { once: true });

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } catch (error) {
    if (callerSignal?.aborted) {
      throw error;
    }

    if (controller.signal.aborted) {
      throw new ApiError("The request took too long. Please try again.", 408);
    }

    throw new ApiError(
      "Could not connect to the server. Please check your connection and try again.",
      0
    );
  } finally {
    window.clearTimeout(timeoutId);
    callerSignal?.removeEventListener("abort", abortFromCaller);
  }
}

export async function apiRequest<T = unknown>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {

  const headers = new Headers(options.headers);

  if (
    !(options.body instanceof FormData) &&
    options.body !== undefined &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const requestOptions: RequestInit = {
    ...options,
    credentials: "include",
    headers,
  };
  const method = (requestOptions.method ?? "GET").toUpperCase();
  const canRetry = isRetryableRequest(method) && !requestOptions.signal?.aborted;

  for (let attempt = 0; ; attempt += 1) {
    let response: Response;

    try {
      response = await requestOnce(apiUrl(endpoint), requestOptions, REQUEST_TIMEOUT_MS);
    } catch (error) {
      if (!canRetry || attempt >= MAX_READ_RETRIES || requestOptions.signal?.aborted) {
        throw error;
      }

      await wait(250 * 2 ** attempt);
      continue;
    }

    const responseText = await response.text();
    let data: Record<string, unknown> | null = null;

    if (responseText) {
      try {
        data = JSON.parse(responseText);
      } catch {
        // Error pages from Tomcat are HTML. Do not show markup to the user.
        data = { message: looksLikeHtml(responseText) ? "" : responseText };
      }
    }

    if (!response.ok) {
      if (canRetry && RETRYABLE_STATUS_CODES.has(response.status) && attempt < MAX_READ_RETRIES) {
        await wait(250 * 2 ** attempt);
        continue;
      }

      throw new ApiError(
        (typeof data?.message === "string" && data.message) || friendlyHttpError(response.status),
        response.status
      );
    }

    return data as T;
  }
}
