// Shared HTTP helper: sends the HttpOnly session cookie cross-origin, shows a loading
// indicator while requests are in flight, and surfaces the server's free-call indicator.

let pendingRequests = 0;

function setLoading(delta) {
  pendingRequests += delta;
  let el = document.getElementById('loading');
  if (!el) {
    el = document.createElement('div');
    el.id = 'loading';
    el.setAttribute('role', 'status');
    el.innerHTML = '<span class="spinner" aria-hidden="true"></span><span class="loading-text"></span>';
    el.querySelector('.loading-text').textContent = msg('loading');
    document.body.appendChild(el);
  }
  el.hidden = pendingRequests <= 0;
}

/** Shows the warning banner when the server says the free allowance is used up. */
function showFreeCallWarning(limit) {
  // Pages with a usage card show it there; others get a banner at the top.
  let el = document.getElementById('usage-warning') || document.getElementById('free-call-warning');
  if (!el) {
    el = document.createElement('p');
    el.id = 'free-call-warning';
    el.className = 'warning';
    el.setAttribute('role', 'alert');
    document.querySelector('main').prepend(el);
  }
  el.textContent = msg('freeCallsExceeded', { limit });
  el.hidden = false;
}

async function api(path, options = {}) {
  setLoading(1);
  try {
    const res = await fetch(window.API_BASE + path, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
    let data = null;
    try { data = await res.json(); } catch { /* non-JSON body */ }
    if (res.headers.get('X-Api-Calls-Exceeded') === 'true') {
      showFreeCallWarning(res.headers.get('X-Api-Calls-Limit') || 20);
    }
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: { error: msg('networkError') } };
  } finally {
    setLoading(-1);
  }
}

/** Server error message if there is one, otherwise the given fallback message key. */
const errorText = (r, fallbackKey) => (r.data && r.data.error) || msg(fallbackKey || 'genericError');

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

async function logout() {
  await api('/api/v1/auth/logout', { method: 'POST' });
  location.href = 'index.html';
}
