async function api(path, options = {}) {
  const res = await fetch(window.API_BASE + path, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  let data = null;
  try { data = await res.json(); } catch { /* non-JSON */ }
  return { ok: res.ok, status: res.status, data };
}

async function logout() {
  await api('/api/v1/auth/logout', { method: 'POST' });
  location.href = 'index.html';
}
