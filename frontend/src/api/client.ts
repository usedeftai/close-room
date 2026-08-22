import { ENV } from '@/constants/env'
import { API_ROUTES, ROUTES } from '@/constants/routes'
import { ApiError } from '@/api/errors'

type ApiFetchOptions = Omit<RequestInit, 'body'> & {
  body?: unknown
  /** Skip the 401 -> refresh -> redirect-to-login dance (used by the /auth/me bootstrap call). */
  skipAuthRedirect?: boolean
}

let refreshPromise: Promise<boolean> | null = null

function refreshAccessToken(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = fetch(`${ENV.API_BASE_URL}${API_ROUTES.auth.refresh}`, {
      method: 'POST',
      credentials: 'include',
    })
      .then((res) => res.ok)
      .catch(() => false)
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

async function safeJson(res: Response): Promise<{ code?: string; message?: string } | null> {
  try {
    return (await res.json()) as { code?: string; message?: string }
  } catch {
    return null
  }
}

export async function apiFetch<T>(path: string, opts: ApiFetchOptions = {}): Promise<T> {
  const { body, skipAuthRedirect, headers, ...rest } = opts

  const doFetch = () =>
    fetch(`${ENV.API_BASE_URL}${path}`, {
      ...rest,
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: body !== undefined ? JSON.stringify(body) : undefined,

    })

  let res = await doFetch()

  if (res.status === 401 && !skipAuthRedirect) {
    const refreshed = await refreshAccessToken()
    if (refreshed) {
      res = await doFetch()
    } else {
      window.location.assign(ROUTES.login)
      throw new ApiError(401, 'UNAUTHENTICATED', 'Not authenticated')
    }
  }

  if (!res.ok) {
    const errBody = await safeJson(res)
    throw new ApiError(res.status, errBody?.code ?? 'UNKNOWN', errBody?.message ?? res.statusText)
  }

  if (res.status === 204) {
    return undefined as T
  }

  return (await res.json()) as T
}

export async function apiFetchGET<T>(path: string, opts: ApiFetchOptions = {}): Promise<T> {
  return apiFetch<T>(path, { ...opts, method: 'GET' })
}


export async function apiFetchPOST<T>(path: string, opts: ApiFetchOptions = {}): Promise<T> {
  return apiFetch<T>(path, { ...opts, method: 'POST' })
}

