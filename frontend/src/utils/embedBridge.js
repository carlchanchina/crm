// Same-origin bridge for L3 pages embedded in the CRM shell iframe.
// The embedded SPA posts its canonical inner URL to the parent so the CRM
// shell URL, sidebar highlight and browser history stay in sync, and posts
// explicit outer-route paths for cross-app links (e.g. CRM Organization).
export const EMBED_BRIDGE_FLAG = '__wekonaCrmExtensionBridge'

export const EMBED_MESSAGE = Object.freeze({
  ROUTE: 'wekona:embed-route',
  NAVIGATE: 'wekona:navigate',
})

const EMBED_PREFIX = '/wekona-crm'

function hasUnsafeChars(value) {
  if (typeof value !== 'string') return true
  if (!value || value.startsWith('//') || value.includes('\\')) return true
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i)
    if (code <= 0x1f || code === 0x7f) return true
  }
  return false
}

function parseRelativeUrl(value, origin) {
  if (hasUnsafeChars(value)) return null
  if (!value.startsWith('/')) return null
  try {
    const parsed = new URL(value, origin)
    return parsed.origin === origin ? parsed : null
  } catch {
    return null
  }
}

export function isEmbedPathname(pathname) {
  return pathname === EMBED_PREFIX || pathname.startsWith(`${EMBED_PREFIX}/`)
}

export function normalizeEmbedRouteUrl(value, origin = window.location.origin) {
  if (!origin) return ''
  const trimmed = typeof value === 'string' ? value.trim() : ''
  const parsed = parseRelativeUrl(trimmed, origin)
  if (!parsed || !isEmbedPathname(parsed.pathname)) return ''
  return parsed.pathname + parsed.search + parsed.hash
}

export function routerLocationFromEmbedUrl(
  value,
  origin = window.location.origin,
) {
  const normalized = normalizeEmbedRouteUrl(value, origin)
  if (!normalized) return null
  const parsed = new URL(normalized, origin)
  const query = {}
  for (const [key, entry] of parsed.searchParams.entries()) {
    if (key === 'embed') continue
    if (key in query) {
      query[key] = Array.isArray(query[key])
        ? [...query[key], entry]
        : [query[key], entry]
    } else {
      query[key] = entry
    }
  }
  return {
    path: parsed.pathname,
    query,
    hash: parsed.hash,
    canonical: parsed.pathname + buildQueryString(query) + parsed.hash,
  }
}

function buildQueryString(query) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query || {})) {
    if (Array.isArray(value))
      value.forEach((item) => params.append(key, String(item)))
    else if (value !== undefined && value !== null)
      params.set(key, String(value))
  }
  const search = params.toString()
  return search ? `?${search}` : ''
}

// Outer shell route -> iframe src. Keeps the inner path/query/hash and
// force-enables embed=1 so the embedded SPA hides its own chrome.
export function buildEmbedSrcForRoute(
  route,
  fallbackSrc = '',
  origin = window.location.origin,
) {
  const fullPath =
    typeof route?.fullPath === 'string'
      ? route.fullPath
      : typeof route?.path === 'string'
        ? route.path + buildQueryString(route?.query) + (route?.hash || '')
        : ''
  if (fullPath && origin) {
    const parsed = parseRelativeUrl(fullPath, origin)
    if (parsed && isEmbedPathname(parsed.pathname)) {
      parsed.searchParams.delete('embed')
      parsed.searchParams.set('embed', '1')
      return parsed.pathname + parsed.search + parsed.hash
    }
  }
  return normalizeEmbedRouteUrl(fallbackSrc, origin)
}

export function normalizeCrmNavigatePath(
  value,
  origin = window.location.origin,
) {
  if (!origin) return ''
  const trimmed = typeof value === 'string' ? value.trim() : ''
  const parsed = parseRelativeUrl(trimmed, origin)
  if (!parsed) return ''
  // Extension paths are synchronized through EMBED_MESSAGE.ROUTE instead.
  if (isEmbedPathname(parsed.pathname)) return ''
  return parsed.pathname + parsed.search + parsed.hash
}

export function parseEmbedMessage(data, origin = window.location.origin) {
  if (!data || typeof data !== 'object') return null
  if (data.type === EMBED_MESSAGE.ROUTE) {
    const routerLocation = routerLocationFromEmbedUrl(data.url, origin)
    if (!routerLocation) return null
    const mode = data.mode === 'replace' ? 'replace' : 'push'
    return { type: EMBED_MESSAGE.ROUTE, ...routerLocation, mode }
  }
  if (data.type === EMBED_MESSAGE.NAVIGATE) {
    const path = normalizeCrmNavigatePath(data.path, origin)
    if (!path) return null
    return { type: EMBED_MESSAGE.NAVIGATE, path }
  }
  return null
}
