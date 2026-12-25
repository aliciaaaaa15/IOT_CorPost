import { SessionTokens } from '../storage/tokenStorage';

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export interface SessionHandlers {
  getTokens: () => Promise<SessionTokens | null>;
  onAccessTokenRefreshed: (newAccessToken: string) => Promise<void>;
  onSessionExpired: () => Promise<void>;
}

export interface RequestConfig {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  auth?: boolean; // True by default; set to false for /auth/register, /auth/login, and /auth/refresh
  headers?: Record<string, string>;
}

export class ApiClient {
  private readonly baseUrl: string;
  private handlers: SessionHandlers | null = null;

  // Stores the active refresh request so concurrent 401s wait for the same result
  private refreshPromise: Promise<string | null> | null = null;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  // Registers token storage and expiration callbacks without coupling ApiClient to React
  setSessionHandlers(handlers: SessionHandlers) {
    this.handlers = handlers;
  }

  async request<T>(path: string, config: RequestConfig = {}): Promise<T> {
    const useAuth = config.auth ?? true;

    // 1. First attempt
    let response = await this.executeFetch(path, config, useAuth);

    // 2. If unauthorized on an authenticated endpoint, try refreshing once and retry once
    if (response.status === 401 && useAuth && this.handlers) {
      const newAccessToken = await this.refreshAccessToken();

      if (newAccessToken) {
        response = await this.executeFetch(path, config, useAuth, newAccessToken);
      } else {
        await this.handlers.onSessionExpired();
        throw await this.parseError(response);
      }
    }

    // 3. Handle non-2xx responses (including if the retried request also returned 401)
    if (!response.ok) {
      throw await this.parseError(response);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  }

  get<T>(path: string, config?: Omit<RequestConfig, 'method' | 'body'>) {
    return this.request<T>(path, { ...config, method: 'GET' });
  }

  post<T>(path: string, body?: unknown, config?: Omit<RequestConfig, 'method' | 'body'>) {
    return this.request<T>(path, { ...config, method: 'POST', body });
  }

  put<T>(path: string, body?: unknown, config?: Omit<RequestConfig, 'method' | 'body'>) {
    return this.request<T>(path, { ...config, method: 'PUT', body });
  }

  patch<T>(path: string, body?: unknown, config?: Omit<RequestConfig, 'method' | 'body'>) {
    return this.request<T>(path, { ...config, method: 'PATCH', body });
  }

  delete<T>(path: string, config?: Omit<RequestConfig, 'method' | 'body'>) {
    return this.request<T>(path, { ...config, method: 'DELETE' });
  }

  // Sends a single HTTP request and attaches Bearer auth if requested
  private async executeFetch(
    path: string,
    config: RequestConfig,
    useAuth: boolean,
    overrideAccessToken?: string
  ): Promise<Response> {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    const url = `${this.baseUrl}${cleanPath}`;

    const headers: Record<string, string> = { ...config.headers };
    if (config.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    if (useAuth) {
      const accessToken =
        overrideAccessToken ?? (await this.handlers?.getTokens())?.accessToken;

      if (accessToken) {
        headers.Authorization = `Bearer ${accessToken}`;
      }
    }

    try {
      return await fetch(url, {
        method: config.method ?? 'GET',
        headers,
        body: config.body !== undefined ? JSON.stringify(config.body) : undefined,
      });
    } catch {
      throw new ApiError(0, 'NETWORK_ERROR', 'Unable to connect to the server.');
    }
  }

  // Deduplicates concurrent refresh calls: if a refresh is already running, reuse its promise
  private async refreshAccessToken(): Promise<string | null> {
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = this.requestNewAccessToken().finally(() => {
      // Always clear the lock once finished (success or failure)
      this.refreshPromise = null;
    });

    return this.refreshPromise;
  }

  // Calls POST /auth/refresh directly so a failed refresh does not trigger another 401 retry loop
  private async requestNewAccessToken(): Promise<string | null> {
    if (!this.handlers) {
      return null;
    }

    const tokens = await this.handlers.getTokens();
    if (!tokens?.refreshToken) {
      return null;
    }

    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: tokens.refreshToken }),
      });
    } catch {
      throw new ApiError(0, 'NETWORK_ERROR', 'Unable to connect to the server.');
    }

    // Only a 401 means the session is over. Any other error keeps the tokens
    if (response.status === 401) {
      return null;
    }
    if (!response.ok) {
      throw await this.parseError(response);
    }

    const data = (await response.json()) as { access_token?: string };
    if (!data.access_token) {
      return null;
    }

    await this.handlers.onAccessTokenRefreshed(data.access_token);
    return data.access_token;
  }

  // Normalizes backend error envelopes ({ error: { code, message } }) into ApiError
  private async parseError(response: Response): Promise<ApiError> {
    let code = `HTTP_${response.status}`;
    let message = response.statusText || 'Request failed.';

    try {
      const data = (await response.json()) as {
        error?: { code?: string; message?: string };
      };
      if (data?.error?.code) code = data.error.code;
      if (data?.error?.message) message = data.error.message;
    } catch {
      // Non-JSON body: keep fallback status code and message
    }

    return new ApiError(response.status, code, message);
  }
}