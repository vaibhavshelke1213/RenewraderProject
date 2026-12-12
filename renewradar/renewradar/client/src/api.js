export async function api(path = '', method = 'GET', body) {
  const res = await fetch(`/api/subscriptions${path}`, {
    method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body),
  }).catch(() => { throw new Error('Cannot reach the server. Check that it is running.'); });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed. Check that the server is running.');
  return data;
}
