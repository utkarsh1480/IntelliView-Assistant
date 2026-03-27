import { useAuth } from "./use-auth";

export function useApi() {
  const { token } = useAuth();

  const apiFetch = async <T>(endpoint: string, options?: RequestInit): Promise<T> => {
    const headers = new Headers(options?.headers);
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    if (!headers.has("Content-Type") && options?.body && typeof options.body === "string") {
      headers.set("Content-Type", "application/json");
    }

    const res = await fetch(endpoint, {
      ...options,
      headers,
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.error || errBody.message || `API error ${res.status}`);
    }

    if (res.status === 204) return {} as T;
    return res.json();
  };

  return { apiFetch };
}
