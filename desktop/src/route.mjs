export function sameRoute(a, b) {
  return Boolean(a && b && a.connectionId === b.connectionId && a.profile === b.profile)
}

export function sameActivation(owner, epoch, currentOwner, currentEpoch) {
  return epoch === currentEpoch && sameRoute(owner, currentOwner)
}

export function revisedOwner(previous, owner) {
  return (previous.owner == null && owner == null) || sameRoute(previous.owner, owner)
    ? previous
    : { owner, revision: previous.revision + 1 }
}

// Hermes v1 coalesces in-flight GETs by route and URL, not activation.
export const summaryPath = (epoch, revision) => `/summary?_activation=${epoch}-${revision}`

export async function routeMode(owner, listRoutes) {
  try {
    const matches = (await listRoutes()).filter(route => sameRoute(owner, route))
    return matches.length === 1 ? matches[0].mode : undefined
  } catch {
    return undefined
  }
}

export function boardUrl(value, mode) {
  let url
  try { url = new URL(value) } catch { return '' }
  if (!['http:', 'https:'].includes(url.protocol)) return ''
  const hostname = url.hostname.replace(/\.$/, '')
  const loopback = hostname === 'localhost' || hostname.endsWith('.localhost') ||
    /^127(?:\.\d+){3}$/.test(hostname) || hostname === '0.0.0.0' ||
    hostname === '[::1]' || hostname === '[::]' || /^\[::ffff:7f[\da-f]{2}:/.test(hostname)
  if (mode !== 'local' && loopback) return ''
  return url.href
}
