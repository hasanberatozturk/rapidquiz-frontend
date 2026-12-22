const BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1').replace(/\/$/, '')
const TIMEOUT_MS = 8000
const RETRY_DELAY_MS = 300

/** The API answered with an error body; branch on `code`, show `message`. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

/** No usable answer from the API, even after one retry. */
export class NetworkError extends Error {
  constructor() {
    super('Sunucuya ulaşılamadı. Bağlantını kontrol edip tekrar dene.')
    this.name = 'NetworkError'
  }
}

export interface RequestOptions {
  method?: 'GET' | 'POST'
  body?: unknown
  token?: string
  cache?: RequestCache
}

async function send(path: string, options: RequestOptions): Promise<Response> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'
  if (options.token) headers.Authorization = `Game ${options.token}`
  return fetch(`${BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    cache: options.cache,
    credentials: 'omit',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let response: Response
  try {
    response = await send(path, options)
  } catch {
    // One retry on network failure (docs §9). If the first POST did reach the
    // server, the retry gets a 409 that the callers already handle.
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS))
    try {
      response = await send(path, options)
    } catch {
      throw new NetworkError()
    }
  }

  let data: unknown
  try {
    data = await response.json()
  } catch {
    // Not our API's JSON: a proxy error page or a cut-off body.
    throw new NetworkError()
  }
  if (!response.ok) {
    const error = (data as { error?: { code?: string; message?: string } }).error
    throw new ApiError(
      response.status,
      error?.code ?? 'unknown',
      error?.message ?? 'Beklenmeyen bir hata oluştu.',
    )
  }
  return data as T
}
