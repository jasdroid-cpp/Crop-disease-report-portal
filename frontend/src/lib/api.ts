
const API_BASE_URL =
  "http://localhost:8085/crop-disease-backend/api";

const API_BASE_PATH =
  "/crop-disease-backend/api";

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
