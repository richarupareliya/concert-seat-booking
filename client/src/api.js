export async function api(path, method = 'GET', data, token) {
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers['X-Session-Token'] = token
  let response
  try {
    response = await fetch('/api' + path, {
      method, headers, body: JSON.stringify(data), signal: AbortSignal.timeout(8000),
    })
  } catch {
    throw new Error('Connection interrupted. Please try again.')
  }
  if (response.status === 204) return
  const result = await response.json().catch(() => null)
  if (!response.ok || !result) {
    throw Object.assign(new Error(result?.error || 'Cannot reach ENCORE. Please retry.'), { status: response.status })
  }
  return result
}

export const money = value => '₹' + value.toLocaleString('en-IN')
export const categories = ['VIP', 'Premium', 'Standard']
export const available = seat => seat.status === 'AVAILABLE'
export const saved = key => {
  const current = 'encore.' + key
  const previous = 'soniq.' + key
  if (!sessionStorage.getItem(current) && sessionStorage.getItem(previous)) {
    sessionStorage.setItem(current,sessionStorage.getItem(previous))
    sessionStorage.removeItem(previous)
  }
  const value = JSON.parse(sessionStorage.getItem(current) || 'null')
  // Older receipts and active holds contain a snapshot of the event.
  for (const item of Array.isArray(value) ? value : [value]) {
    if (item?.concert?.id === 1) {
      item.concert.artist = 'Afterglow Live'
      item.concert.title = 'Afterglow Live - Midnight Frequencies'
    }
  }
  return value
}
export const save = (key, value) => sessionStorage.setItem('encore.' + key, JSON.stringify(value))


