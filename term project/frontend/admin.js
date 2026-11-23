const $ = (id) => document.getElementById(id);
$('logout').addEventListener('click', logout);

(async () => {
  const r = await api('/api/v1/admin/users');
  if (r.status === 401) { location.href = 'index.html'; return; }
  if (r.status === 403) { location.href = 'user.html'; return; }
  if (!r.ok) { $('msg').textContent = (r.data && r.data.error) || 'Failed to load users'; return; }
  const body = $('users');
  for (const u of r.data) {
    const tr = document.createElement('tr');
    for (const val of [u.email, u.role, new Date(u.createdAt).toLocaleString(), u.totalRequests]) {
      const td = document.createElement('td');
      td.textContent = val;
      tr.appendChild(td);
    }
    body.appendChild(tr);
  }
})();
