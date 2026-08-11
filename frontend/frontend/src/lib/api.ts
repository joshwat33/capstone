/**
 * Shared API client.
 *
 * All calls use the /api prefix which Vite's dev proxy rewrites to
 * http://127.0.0.1:5000 so there are no CORS issues in development.
 */

const BASE = '/api'

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  })

  const json = await res.json().catch(() => ({}))

  if (!res.ok) {
    throw new Error((json as { error?: string }).error ?? `Request failed (${res.status})`)
  }

  return json as T
}

/** POST with multipart/form-data — do NOT set Content-Type manually */
async function upload(path: string, formData: FormData): Promise<unknown> {
  const res = await fetch(`${BASE}${path}`, { method: 'POST', body: formData })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error((json as { error?: string }).error ?? `Upload failed (${res.status})`)
  return json
}

export const api = {
  get:    <T>(path: string)                 => request<T>('GET',    path),
  post:   <T>(path: string, body?: unknown) => request<T>('POST',   path, body),
  patch:  <T>(path: string, body?: unknown) => request<T>('PATCH',  path, body),
  delete: <T>(path: string)                 => request<T>('DELETE', path),
  upload,
}
