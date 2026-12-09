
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

  // Remove repeated backend prefixes.
  while (
    normalizedPath.startsWith(API_BASE_PATH)
  ) {
    normalizedPath =
      normalizedPath.substring(API_BASE_PATH.length);
  }

  if (!normalizedPath.startsWith("/")) {
    normalizedPath = `/${normalizedPath}`;
  }

  return `${API_BASE_URL}${normalizedPath}`;
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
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

  const response = await fetch(apiUrl(endpoint), {
    ...options,
    credentials: "include",
    headers,
  });

  const responseText = await response.text();

  let data: any = null;

  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      data = { message: responseText };
    }
  }

  if (!response.ok) {
    throw new ApiError(
      data?.message ||
        `Request failed: ${response.status}`,
      response.status
    );
  }

  return data as T;
}
