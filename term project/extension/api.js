import { API_BASE } from './config.js';

// Bearer token lives in chrome.storage.local; the extension never sees the Gemini key.
export async function getSession() {
  const { session } = await chrome.storage.local.get('session');
  return session ?? null;
}

export async function setSession(session) {
  if (session) await chrome.storage.local.set({ session });
  else await chrome.storage.local.remove('session');
}

export async function api(path, { method = 'GET', body } = {}) {
  const session = await getSession();
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (session?.token) headers.Authorization = `Bearer ${session.token}`;
  let res;
  try {
    res = await fetch(API_BASE + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'omit',
    });
  } catch {
    return { ok: false, status: 0, data: { error: "Can't reach the Watch Alerts server." } };
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* non-JSON */
  }
  if (res.status === 401 && session) await setSession(null);
  return { ok: res.ok, status: res.status, data };
}

export const errorText = (r, fallback = 'Something went wrong') => (r.data && r.data.error) || fallback;
